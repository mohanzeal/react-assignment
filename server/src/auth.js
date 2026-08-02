import jwt from 'jsonwebtoken'

const getJwtSecret = () => process.env.JWT_SECRET || 'development-only-secret-change-me'

export function issueToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    getJwtSecret(),
    { expiresIn: '8h' }
  )
}

export function requireAuth(request, response, next) {
  const [scheme, token] = (request.headers.authorization || '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    return response.status(401).json({ error: 'Authentication is required.' })
  }

  try {
    request.auth = jwt.verify(token, getJwtSecret())
    return next()
  } catch {
    return response.status(401).json({ error: 'Your session is invalid or expired.' })
  }
}

export function requireRole(...roles) {
  return (request, response, next) => {
    if (!roles.includes(request.auth.role)) {
      return response.status(403).json({ error: 'You do not have permission to perform this action.' })
    }
    return next()
  }
}
