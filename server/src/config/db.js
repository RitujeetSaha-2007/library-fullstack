import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { Book } from '../models/Book.js'
import { Issue } from '../models/Issue.js'

const INITIAL_BOOKS = [
  {
    title: 'Clean Code',
    author: 'Robert C. Martin',
    isbn: '9780132350884',
    category: 'Software Engineering',
    publishedYear: 2008,
    totalCopies: 5,
    availableCopies: 4,
  },
  {
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen',
    isbn: '9780262046305',
    category: 'Algorithms',
    publishedYear: 2022,
    totalCopies: 6,
    availableCopies: 5,
  },
  {
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '9781449373320',
    category: 'Distributed Systems',
    publishedYear: 2017,
    totalCopies: 4,
    availableCopies: 4,
  },
  {
    title: 'Database System Concepts',
    author: 'Abraham Silberschatz',
    isbn: '9780078022159',
    category: 'Databases',
    publishedYear: 2019,
    totalCopies: 3,
    availableCopies: 2,
  },
  {
    title: 'Operating System Concepts',
    author: 'Abraham Silberschatz',
    isbn: '9781119800361',
    category: 'Operating Systems',
    publishedYear: 2018,
    totalCopies: 4,
    availableCopies: 4,
  },
]

let dbMode = 'memory'
let memorySeeded = false
let lastDbError = null

export function getDbStatus() {
  return {
    mode: isMongoConnected() ? 'mongodb' : dbMode,
    hasUri: Boolean(process.env.MONGODB_URI),
    error: lastDbError,
  }
}

export const memoryStore = {
  users: [],
  books: [],
  issues: [],
  reservations: [],
}

export function isMongoConnected() {
  return dbMode === 'mongodb' && mongoose.connection.readyState === 1
}

export async function seedMemoryStore() {
  if (memorySeeded) return
  memorySeeded = true

  const libHash = await bcrypt.hash('Library@123', 10)
  const stuHash = await bcrypt.hash('Student@123', 10)

  memoryStore.users.push(
    {
      _id: 'usr-librarian-1',
      name: 'Chief Librarian',
      email: 'librarian@college.edu',
      passwordHash: libHash,
      role: 'librarian',
      studentId: 'STAFF-001',
      createdAt: new Date().toISOString(),
    },
    {
      _id: 'usr-student-1',
      name: 'Ritujeet Saha',
      email: 'student@college.edu',
      passwordHash: stuHash,
      role: 'student',
      studentId: 'CS2024-001',
      createdAt: new Date().toISOString(),
    },
  )

  memoryStore.books = INITIAL_BOOKS.map((book, idx) => ({
    _id: `bk-${101 + idx}`,
    ...book,
    createdAt: new Date(Date.now() - idx * 60000).toISOString(),
  }))
  memoryStore.reservations = []

  memoryStore.issues = [
    {
      _id: 'iss-201',
      bookId: 'bk-101',
      bookTitle: 'Clean Code',
      userId: 'usr-student-1',
      studentName: 'Ritujeet Saha',
      studentId: 'CS2024-001',
      issuedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
      dueDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
      returnedAt: null,
      status: 'issued',
    },
    {
      _id: 'iss-202',
      bookId: 'bk-102',
      bookTitle: 'Introduction to Algorithms',
      userId: null,
      studentName: 'Priya Nair',
      studentId: 'CS2024-027',
      issuedAt: new Date(Date.now() - 18 * 86400000).toISOString(),
      dueDate: new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10),
      returnedAt: null,
      status: 'issued',
    },
  ]
}

async function seedMongo() {
  const userCount = await User.countDocuments()
  if (userCount === 0) {
    const libHash = await bcrypt.hash('Library@123', 10)
    const stuHash = await bcrypt.hash('Student@123', 10)
    await User.insertMany([
      {
        name: 'Chief Librarian',
        email: 'librarian@college.edu',
        passwordHash: libHash,
        role: 'librarian',
        studentId: 'STAFF-001',
      },
      {
        name: 'Ritujeet Saha',
        email: 'student@college.edu',
        passwordHash: stuHash,
        role: 'student',
        studentId: 'CS2024-001',
      },
    ])
  }

  const bookCount = await Book.countDocuments()
  if (bookCount === 0) {
    const createdBooks = await Book.insertMany(INITIAL_BOOKS)
    const firstStudent = await User.findOne({ role: 'student' })
    if (createdBooks.length >= 2) {
      await Issue.insertMany([
        {
          bookId: createdBooks[0]._id,
          bookTitle: createdBooks[0].title,
          userId: firstStudent?._id || null,
          studentName: firstStudent?.name || 'Ritujeet Saha',
          studentId: firstStudent?.studentId || 'CS2024-001',
          dueDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
          status: 'issued',
        },
        {
          bookId: createdBooks[1]._id,
          bookTitle: createdBooks[1].title,
          studentName: 'Priya Nair',
          studentId: 'CS2024-027',
          dueDate: new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10),
          status: 'issued',
        },
      ])
    }
  }
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    dbMode = 'memory'
    await seedMemoryStore()
    return { mode: 'memory' }
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
    dbMode = 'mongodb'
    lastDbError = null
    await seedMongo()
    return { mode: 'mongodb' }
  } catch (err) {
    lastDbError = err.message
    if (process.env.NODE_ENV !== 'test') {
      console.warn('MongoDB unavailable, using in-memory fallback:', err.message)
    }
    dbMode = 'memory'
    await seedMemoryStore()
    return { mode: 'memory' }
  }
}
