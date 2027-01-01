import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import { connectDatabase, getDbStatus, isMongoConnected, memoryStore } from './config/db.js'
import { Book } from './models/Book.js'
import { Issue } from './models/Issue.js'
import authRoutes from './routes/authRoutes.js'
import booksRoutes from './routes/booksRoutes.js'
import issuesRoutes from './routes/issuesRoutes.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist')

export function createApp() {
  const app = express()

  app.use(cors())
  app.use(express.json())

  let dbInitPromise = null
  app.use(async (_req, _res, next) => {
    if (!dbInitPromise) {
      dbInitPromise = connectDatabase()
    }
    await dbInitPromise
    next()
  })

  app.get('/api/health', (_req, res) => {
    const dbStatus = getDbStatus()
    res.status(200).json({
      status: 'ok',
      database: dbStatus.mode,
      mongoConfigured: dbStatus.hasUri,
      mongoError: dbStatus.error,
      timestamp: new Date().toISOString(),
    })
  })

  app.get('/api/stats', async (_req, res) => {
    const books = isMongoConnected() ? await Book.find().lean() : memoryStore.books
    const issues = isMongoConnected() ? await Issue.find().lean() : memoryStore.issues
    const today = new Date().toISOString().slice(0, 10)

    const totalCopies = books.reduce((sum, b) => sum + b.totalCopies, 0)
    const availableCopies = books.reduce((sum, b) => sum + b.availableCopies, 0)
    const activeIssues = issues.filter((i) => i.status === 'issued')
    const overdueIssues = activeIssues.filter((i) => i.dueDate < today)

    res.status(200).json({
      data: {
        totalTitles: books.length,
        totalCopies,
        availableCopies,
        activeIssuesCount: activeIssues.length,
        overdueIssuesCount: overdueIssues.length,
      },
    })
  })

  app.get('/api/stats/categories', async (_req, res) => {
    const books = isMongoConnected() ? await Book.find().lean() : memoryStore.books
    const map = new Map()
    for (const book of books) {
      const current = map.get(book.category) || {
        category: book.category,
        titlesCount: 0,
        totalCopies: 0,
        availableCopies: 0,
      }
      current.titlesCount += 1
      current.totalCopies += book.totalCopies
      current.availableCopies += book.availableCopies
      map.set(book.category, current)
    }
    res.status(200).json({ data: Array.from(map.values()) })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/books', booksRoutes)
  app.use('/api/issues', issuesRoutes)

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: 'Not Found',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    })
  })

  if (fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
    app.use(express.static(CLIENT_DIST))
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(CLIENT_DIST, 'index.html'))
    })
  }

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid JSON' })
    }
    return res.status(500).json({
      error: 'Internal Server Error',
      message: err?.message || 'Unexpected error',
    })
  })

  return app
}

export default createApp()
