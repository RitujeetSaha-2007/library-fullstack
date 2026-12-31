import jwt from 'jsonwebtoken'

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev-college-library-secret-key'
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
      studentId: user.studentId || '',
    },
    getJwtSecret(),
    { expiresIn: '7d' },
  )
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication token is required',
    })
  }

  try {
    const payload = jwt.verify(token, getJwtSecret())
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      studentId: payload.studentId || '',
    }
    return next()
  } catch {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired authentication token',
    })
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required',
      })
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `Access restricted to ${allowedRoles.join(' or ')} role`,
      })
    }

    return next()
  }
}
