import bcrypt from 'bcryptjs'
import { isMongoConnected, memoryStore } from '../config/db.js'
import { User } from '../models/User.js'
import { signAuthToken } from '../middleware/auth.js'

function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.studentId || '',
  }
}

export async function signup(req, res) {
  const { name, email, password, role = 'student', studentId = '' } = req.body || {}
  const errors = []

  if (typeof name !== 'string' || name.trim().length < 2) {
    errors.push('name must be at least 2 characters')
  }
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.push('valid email is required')
  }
  if (typeof password !== 'string' || password.length < 6) {
    errors.push('password must be at least 6 characters')
  }
  if (!['student', 'librarian'].includes(role)) {
    errors.push('role must be student or librarian')
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation Error', details: errors })
  }

  const normalizedEmail = email.trim().toLowerCase()
  const passwordHash = await bcrypt.hash(password, 10)
  const normalizedStudentId =
    typeof studentId === 'string' && studentId.trim()
      ? studentId.trim().toUpperCase()
      : role === 'librarian'
        ? `STAFF-${Date.now().toString().slice(-3)}`
        : `STU-${Date.now().toString().slice(-4)}`

  if (isMongoConnected()) {
    const existing = await User.findOne({ email: normalizedEmail })
    if (existing) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'An account with this email already exists',
      })
    }

    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      studentId: normalizedStudentId,
    })

    const token = signAuthToken(created)
    return res.status(201).json({
      message: 'Account created successfully',
      token,
      user: sanitizeUser(created),
    })
  }

  const existing = memoryStore.users.find((u) => u.email === normalizedEmail)
  if (existing) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'An account with this email already exists',
    })
  }

  const created = {
    _id: `usr-${Date.now().toString(36)}`,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    studentId: normalizedStudentId,
    createdAt: new Date().toISOString(),
  }
  memoryStore.users.push(created)

  const token = signAuthToken(created)
  return res.status(201).json({
    message: 'Account created successfully',
    token,
    user: sanitizeUser(created),
  })
}

export async function login(req, res) {
  const { email, password } = req.body || {}
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({
      error: 'Validation Error',
      details: ['email and password are required'],
    })
  }

  const normalizedEmail = email.trim().toLowerCase()
  const user = isMongoConnected()
    ? await User.findOne({ email: normalizedEmail })
    : memoryStore.users.find((u) => u.email === normalizedEmail)

  if (!user) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid email or password',
    })
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash)
  if (!isMatch) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid email or password',
    })
  }

  const token = signAuthToken(user)
  return res.status(200).json({
    message: 'Login successful',
    token,
    user: sanitizeUser(user),
  })
}

export function getCurrentUser(req, res) {
  return res.status(200).json({ user: req.user })
}
