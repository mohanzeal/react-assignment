import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcrypt'

const __dirname = dirname(fileURLToPath(import.meta.url))
const databasePath = resolve(__dirname, '../data/db.json')
let writeQueue = Promise.resolve()

export async function readDatabase() {
  const contents = await readFile(databasePath, 'utf8')
  return JSON.parse(contents)
}

export function updateDatabase(mutator) {
  writeQueue = writeQueue.then(async () => {
    const database = await readDatabase()
    const result = await mutator(database)
    const temporaryPath = `${databasePath}.${process.pid}.tmp`
    await writeFile(temporaryPath, `${JSON.stringify(database, null, 2)}\n`)
    await rename(temporaryPath, databasePath)
    return result
  })

  return writeQueue
}

export async function seedDatabase() {
  await mkdir(dirname(databasePath), { recursive: true })
  const database = await readDatabase()
  if (database.users.length > 0) return

  const now = new Date().toISOString()
  const [adminPasswordHash, adjusterPasswordHash, viewerPasswordHash] =
    await Promise.all(
      ['Admin@123', 'Adjuster@123', 'Viewer@123'].map((password) =>
        bcrypt.hash(password, 10)
      )
    )

  database.users = [
    { id: 'usr-admin', name: 'Avery Admin', email: 'admin@abc-insurance.demo', role: 'admin', passwordHash: adminPasswordHash },
    { id: 'usr-adjuster', name: 'Jordan Adjuster', email: 'adjuster@abc-insurance.demo', role: 'adjuster', passwordHash: adjusterPasswordHash },
    { id: 'usr-viewer', name: 'Riley Viewer', email: 'viewer@abc-insurance.demo', role: 'viewer', passwordHash: viewerPasswordHash }
  ]

  const statuses = ['New', 'In review', 'Pending', 'Approved', 'Closed']
  const priorities = ['Low', 'Medium', 'High']
  database.claims = Array.from({ length: 20000 }, (_, index) => {
    const number = index + 1
    return {
      id: `clm-${String(number).padStart(5, '0')}`,
      claimNumber: `ABC-2026-${String(number).padStart(6, '0')}`,
      claimant: `Claimant ${number}`,
      policyNumber: `POL-${String(100000 + number)}`,
      status: statuses[index % statuses.length],
      priority: priorities[index % priorities.length],
      amount: 1000 + ((index * 739) % 125000),
      assignedTo: index % 3 === 0 ? 'usr-adjuster' : null,
      createdAt: new Date(Date.UTC(2026, 0, 1 + (index % 180))).toISOString(),
      updatedAt: now
    }
  })
  database.documents = [
    {
      id: 'doc-00001',
      claimId: 'clm-00001',
      name: 'Claim evidence.pdf',
      fileName: 'sample-claim.pdf',
      contentType: 'application/pdf',
      sizeBytes: 5242880,
      pageCount: 24,
      createdAt: now
    }
  ]
  database.comments = []
  database.jobs = []
  database.auditEvents = [{ id: 'evt-seed', action: 'database.seeded', actorId: 'usr-admin', createdAt: now }]

  const temporaryPath = `${databasePath}.${process.pid}.tmp`
  await writeFile(temporaryPath, `${JSON.stringify(database, null, 2)}\n`)
  await rename(temporaryPath, databasePath)
}
