import { createReadStream, existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcrypt'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { PDFDocument } from 'pdf-lib'

const __dirname = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(__dirname, '../.env') })

import { issueToken, requireAuth, requireRole } from './auth.js'
import { readDatabase, seedDatabase, updateDatabase } from './database.js'

const app = express()
const port = Number(process.env.PORT || 4000)
const uploadsDirectory = resolve(__dirname, '../uploads')

app.disable('x-powered-by')
// const clientOrigin = process.env.CLIENT_ORIGIN || '*'
const clientOrigin =  '*'

app.use(cors({ origin: clientOrigin }))
app.use(express.json({ limit: '1mb' }))

const publicUser = ({ passwordHash, ...user }) => user
const findClaim = (database, id) => database.claims.find((claim) => claim.id === id)
const canAccessClaim = (user, claim) => true

app.get('/health', (_request, response) => response.json({ status: 'ok' }))

app.post('/auth/login', async (request, response) => {
  const { email, password } = request.body || {}
  if (typeof email !== 'string' || typeof password !== 'string') {
    return response.status(400).json({ error: 'Email and password are required.' })
  }

  const database = await readDatabase()
  const user = database.users.find((candidate) => candidate.email.toLowerCase() === email.toLowerCase())
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return response.status(401).json({ error: 'Invalid email or password.' })
  }

  return response.json({ token: issueToken(user), user: publicUser(user) })
})

app.get('/auth/me', requireAuth, async (request, response) => {
  const database = await readDatabase()
  const user = database.users.find((candidate) => candidate.id === request.auth.sub)
  return user ? response.json({ user: publicUser(user) }) : response.status(401).json({ error: 'User no longer exists.' })
})

app.get('/claims', requireAuth, async (request, response) => {
  const database = await readDatabase()
  const page = Math.max(1, Number(request.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(request.query.pageSize) || 50))
  const search = String(request.query.search || '').trim().toLowerCase()
  const status = String(request.query.status || '').trim()
  const priority = String(request.query.priority || '').trim()
  const claimNumber = String(request.query.claimNumber || '').trim().toLowerCase()
  const claimant = String(request.query.claimant || '').trim().toLowerCase()
  const policyNumber = String(request.query.policyNumber || '').trim().toLowerCase()
  const sortBy = ['claimNumber', 'claimant', 'status', 'priority', 'amount', 'createdAt'].includes(request.query.sortBy) ? request.query.sortBy : 'createdAt'
  const sortDirection = request.query.sortDirection === 'asc' ? 1 : -1

  let claims = database.claims.filter((claim) => canAccessClaim(request.auth, claim))
  if (status) claims = claims.filter((claim) => claim.status === status)
  if (priority) claims = claims.filter((claim) => claim.priority === priority)
  if (claimNumber) claims = claims.filter((claim) => claim.claimNumber.toLowerCase().includes(claimNumber))
  if (claimant) claims = claims.filter((claim) => claim.claimant.toLowerCase().includes(claimant))
  if (policyNumber) claims = claims.filter((claim) => claim.policyNumber.toLowerCase().includes(policyNumber))
  if (search) claims = claims.filter((claim) => `${claim.claimNumber} ${claim.claimant} ${claim.policyNumber}`.toLowerCase().includes(search))
  claims.sort((left, right) => String(left[sortBy]).localeCompare(String(right[sortBy]), undefined, { numeric: true }) * sortDirection)

  const total = claims.length
  return response.json({ data: claims.slice((page - 1) * pageSize, page * pageSize), pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } })
})

app.get('/claims/:claimId', requireAuth, async (request, response) => {
  const database = await readDatabase()
  const claim = findClaim(database, request.params.claimId)
  if (!claim) return response.status(404).json({ error: 'Claim not found.' })
  if (!canAccessClaim(request.auth, claim)) return response.status(403).json({ error: 'You cannot access this claim.' })
  return response.json({ claim })
})

app.patch('/claims/:claimId', requireAuth, requireRole('admin', 'adjuster'), async (request, response) => {
  const allowedFields = ['status', 'priority', 'amount']
  const changes = Object.fromEntries(Object.entries(request.body || {}).filter(([key]) => allowedFields.includes(key)))
  const claim = await updateDatabase((database) => {
    const found = findClaim(database, request.params.claimId)
    if (!found) return null
    Object.assign(found, changes, { updatedAt: new Date().toISOString() })
    database.auditEvents.push({ id: crypto.randomUUID(), action: 'claim.updated', actorId: request.auth.sub, claimId: found.id, createdAt: found.updatedAt })
    return found
  })
  return claim ? response.json({ claim }) : response.status(404).json({ error: 'Claim not found.' })
})

app.post('/claims/:claimId/assign', requireAuth, requireRole('admin'), async (request, response) => {
  const { userId } = request.body || {}
  const claim = await updateDatabase((database) => {
    const found = findClaim(database, request.params.claimId)
    const assignee = database.users.find((user) => user.id === userId && user.role === 'adjuster')
    if (!found || !assignee) return null
    found.assignedTo = assignee.id
    found.updatedAt = new Date().toISOString()
    return found
  })
  return claim ? response.json({ claim }) : response.status(400).json({ error: 'A valid claim and adjuster are required.' })
})

app.delete('/claims/:claimId', requireAuth, requireRole('admin'), async (request, response) => {
  const deleted = await updateDatabase((database) => {
    const index = database.claims.findIndex((claim) => claim.id === request.params.claimId)
    if (index === -1) return false
    database.claims.splice(index, 1)
    database.documents = database.documents.filter((document) => document.claimId !== request.params.claimId)
    return true
  })
  return deleted ? response.status(204).end() : response.status(404).json({ error: 'Claim not found.' })
})

app.get('/claims/:claimId/documents', requireAuth, async (request, response) => {
  const database = await readDatabase()
  const claim = findClaim(database, request.params.claimId)
  if (!claim) return response.status(404).json({ error: 'Claim not found.' })
  if (!canAccessClaim(request.auth, claim)) return response.status(403).json({ error: 'You cannot access this claim.' })
  let docs = database.documents.filter((document) => document.claimId === claim.id)
  if (docs.length === 0) {
    docs = [{
      id: `doc-${claim.id}`,
      claimId: claim.id,
      name: `${claim.claimNumber} Evidence.pdf`,
      fileName: 'sample-claim.pdf',
      contentType: 'application/pdf',
      sizeBytes: 5242880,
      pageCount: 24,
      createdAt: claim.createdAt
    }]
  }
  return response.json({ data: docs })
})

app.get('/documents/:documentId/stream', requireAuth, async (request, response) => {
  const database = await readDatabase()
  let document = database.documents.find((item) => item.id === request.params.documentId)
  let claim = document && findClaim(database, document.claimId)
  
  if (!document && request.params.documentId.startsWith('doc-clm-')) {
    const claimId = request.params.documentId.replace('doc-', '')
    claim = findClaim(database, claimId)
    if (claim) {
      document = {
        id: request.params.documentId,
        claimId: claim.id,
        name: `${claim.claimNumber} Evidence.pdf`,
        fileName: 'sample-claim.pdf',
        contentType: 'application/pdf',
        sizeBytes: 5242880,
        pageCount: 24,
        createdAt: claim.createdAt
      }
    }
  }

  if (!document || !claim) return response.status(404).json({ error: 'Document not found.' })
  if (!canAccessClaim(request.auth, claim)) return response.status(403).json({ error: 'You cannot access this document.' })
  const path = resolve(uploadsDirectory, document.fileName)
  if (!existsSync(path)) return response.status(404).json({ error: 'The demo document has not been uploaded yet.' })
  response.type(document.contentType)
  return createReadStream(path).pipe(response)
})

app.get('/documents/:documentId/pages/:pageNumber', requireAuth, async (request, response) => {
  const database = await readDatabase()
  let document = database.documents.find((item) => item.id === request.params.documentId)
  let claim = document && findClaim(database, document.claimId)
  
  if (!claim) {
    const claimId = request.params.documentId.replace('doc-', '')
    claim = findClaim(database, claimId) || database.claims[0]
  }

  if (!document && claim) {
    document = {
      id: request.params.documentId,
      claimId: claim.id,
      name: `${claim.claimNumber} Evidence.pdf`,
      fileName: 'sample-claim.pdf',
      contentType: 'application/pdf',
      sizeBytes: 38666,
      pageCount: 24,
      createdAt: claim.createdAt
    }
  }

  if (!document || !claim) return response.status(404).json({ error: 'Document not found.' })
  if (!canAccessClaim(request.auth, claim)) return response.status(403).json({ error: 'You cannot access this document.' })
  const path = resolve(uploadsDirectory, document.fileName)
  if (!existsSync(path)) return response.status(404).json({ error: 'The demo document has not been uploaded yet.' })

  const pageNum = parseInt(request.params.pageNumber, 10)
  if (isNaN(pageNum) || pageNum < 1 || pageNum > (document.pageCount || 24)) {
    return response.status(400).json({ error: 'Invalid page number.' })
  }

  try {
    const pdfBytes = await readFile(path)
    const srcDoc = await PDFDocument.load(pdfBytes)
    
    const pageIndex = Math.min(pageNum - 1, srcDoc.getPageCount() - 1)
    
    // Slice out the single page requested from uploads/sample-claim.pdf
    const singlePageDoc = await PDFDocument.create()
    const [copiedPage] = await singlePageDoc.copyPages(srcDoc, [pageIndex])
    singlePageDoc.addPage(copiedPage)

    const singlePageBytes = await singlePageDoc.save()
    
    response.setHeader('Content-Type', 'application/pdf')
    response.setHeader('Content-Length', String(singlePageBytes.length))
    response.setHeader('X-Page-Number', String(pageNum))
    response.setHeader('X-Total-Pages', String(srcDoc.getPageCount()))
    response.setHeader('Cache-Control', 'public, max-age=3600')

    return response.send(Buffer.from(singlePageBytes))
  } catch (err) {
    console.error(`Error streaming page ${pageNum} from PDF:`, err)
    return response.status(500).json({ error: 'Failed to stream requested PDF page.' })
  }
})

app.get('/documents/:documentId/comments', requireAuth, async (request, response) => {
  const database = await readDatabase()
  const document = database.documents.find((item) => item.id === request.params.documentId)
  const claim = document && findClaim(database, document.claimId)
  if (!document || !claim) return response.status(404).json({ error: 'Document not found.' })
  if (!canAccessClaim(request.auth, claim)) return response.status(403).json({ error: 'You cannot access this document.' })
  return response.json({ data: database.comments.filter((comment) => comment.documentId === document.id) })
})

app.post('/documents/:documentId/comments', requireAuth, requireRole('admin', 'adjuster'), async (request, response) => {
  const { body, page = 1 } = request.body || {}
  if (typeof body !== 'string' || !body.trim()) return response.status(400).json({ error: 'A comment body is required.' })
  const comment = await updateDatabase((database) => {
    const document = database.documents.find((item) => item.id === request.params.documentId)
    if (!document) return null
    const item = { id: crypto.randomUUID(), documentId: document.id, authorId: request.auth.sub, body: body.trim(), page: Number(page), createdAt: new Date().toISOString() }
    database.comments.push(item)
    return item
  })
  return comment ? response.status(201).json({ comment }) : response.status(404).json({ error: 'Document not found.' })
})

app.post('/documents/:documentId/operations', requireAuth, requireRole('admin', 'adjuster'), async (request, response) => {
  const { type } = request.body || {}
  if (!['split', 'merge', 'delete-pages'].includes(type)) return response.status(400).json({ error: 'type must be split, merge, or delete-pages.' })
  const job = await updateDatabase((database) => {
    if (!database.documents.some((item) => item.id === request.params.documentId)) return null
    const item = { id: crypto.randomUUID(), documentId: request.params.documentId, type, status: 'queued', progress: 0, requestedBy: request.auth.sub, createdAt: new Date().toISOString() }
    database.jobs.push(item)
    return item
  })
  if (!job) return response.status(404).json({ error: 'Document not found.' })
  setTimeout(() => updateDatabase((database) => {
    const queued = database.jobs.find((item) => item.id === job.id)
    if (queued) Object.assign(queued, { status: 'complete', progress: 100, completedAt: new Date().toISOString() })
  }).catch(console.error), 1500)
  return response.status(202).json({ job })
})

app.get('/jobs/:jobId', requireAuth, async (request, response) => {
  const database = await readDatabase()
  const job = database.jobs.find((item) => item.id === request.params.jobId)
  if (!job) return response.status(404).json({ error: 'Job not found.' })
  return response.json({ job })
})

app.use((error, _request, response, _next) => {
  console.error(error)
  response.status(500).json({ error: 'An unexpected server error occurred.' })
})

await seedDatabase()
app.listen(port, () => console.log(`Claims API listening at http://localhost:${port}`))
