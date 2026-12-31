import { isMongoConnected, memoryStore } from '../config/db.js'
import { Book } from '../models/Book.js'
import { Issue } from '../models/Issue.js'

function formatBook(doc) {
  return {
    id: String(doc._id),
    title: doc.title,
    author: doc.author,
    isbn: doc.isbn,
    category: doc.category,
    publishedYear: doc.publishedYear,
    totalCopies: doc.totalCopies,
    availableCopies: doc.availableCopies,
    createdAt: doc.createdAt,
  }
}

function validateBook(body, partial = false) {
  const errors = []
  const data = {}

  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 2) {
      errors.push('title must be at least 2 characters')
    } else {
      data.title = body.title.trim()
    }
  }
  if (!partial || body.author !== undefined) {
    if (typeof body.author !== 'string' || body.author.trim().length < 2) {
      errors.push('author must be at least 2 characters')
    } else {
      data.author = body.author.trim()
    }
  }
  if (!partial || body.isbn !== undefined) {
    const isbn = typeof body.isbn === 'string' ? body.isbn.replace(/[-\s]/g, '') : ''
    if (!/^\d{10}(\d{3})?$/.test(isbn)) {
      errors.push('isbn must be a valid 10- or 13-digit ISBN')
    } else {
      data.isbn = isbn
    }
  }
  if (!partial || body.category !== undefined) {
    if (typeof body.category !== 'string' || body.category.trim().length < 2) {
      errors.push('category is required')
    } else {
      data.category = body.category.trim()
    }
  }
  if (!partial || body.publishedYear !== undefined) {
    const year = Number(body.publishedYear)
    if (!Number.isInteger(year) || year < 1450 || year > new Date().getFullYear() + 1) {
      errors.push('publishedYear must be a valid year')
    } else {
      data.publishedYear = year
    }
  }
  if (!partial || body.totalCopies !== undefined) {
    const copies = Number(body.totalCopies)
    if (!Number.isInteger(copies) || copies < 1 || copies > 500) {
      errors.push('totalCopies must be an integer between 1 and 500')
    } else {
      data.totalCopies = copies
    }
  }

  return { valid: errors.length === 0, errors, data }
}

export async function listBooks(req, res) {
  const { search = '', category = '', page = '1', limit = '12' } = req.query
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1)
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12))

  let items = isMongoConnected()
    ? (await Book.find().sort({ createdAt: -1 }).lean()).map(formatBook)
    : [...memoryStore.books].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map(formatBook)

  const q = String(search).trim().toLowerCase()
  if (q) {
    items = items.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q),
    )
  }

  const cat = String(category).trim().toLowerCase()
  if (cat && cat !== 'all') {
    items = items.filter((b) => b.category.toLowerCase() === cat)
  }

  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / limitNum))
  const paginated = items.slice((pageNum - 1) * limitNum, pageNum * limitNum)

  return res.status(200).json({
    data: paginated,
    pagination: { total, page: pageNum, limit: limitNum, totalPages },
  })
}

export async function createBook(req, res) {
  const { valid, errors, data } = validateBook(req.body || {}, false)
  if (!valid) {
    return res.status(400).json({ error: 'Validation Error', details: errors })
  }

  if (isMongoConnected()) {
    const exists = await Book.findOne({ isbn: data.isbn })
    if (exists) {
      return res.status(409).json({ error: 'Conflict', message: 'ISBN already exists' })
    }
    const created = await Book.create({ ...data, availableCopies: data.totalCopies })
    return res.status(201).json({ message: 'Book created', data: formatBook(created) })
  }

  if (memoryStore.books.some((b) => b.isbn === data.isbn)) {
    return res.status(409).json({ error: 'Conflict', message: 'ISBN already exists' })
  }
  const created = {
    _id: `bk-${Date.now().toString(36)}`,
    ...data,
    availableCopies: data.totalCopies,
    createdAt: new Date().toISOString(),
  }
  memoryStore.books.unshift(created)
  return res.status(201).json({ message: 'Book created', data: formatBook(created) })
}

export async function updateBook(req, res) {
  const { valid, errors, data } = validateBook(req.body || {}, true)
  if (!valid) {
    return res.status(400).json({ error: 'Validation Error', details: errors })
  }

  if (isMongoConnected()) {
    const existing = await Book.findById(req.params.id)
    if (!existing) {
      return res.status(404).json({ error: 'Not Found', message: 'Book not found' })
    }
    const issued = existing.totalCopies - existing.availableCopies
    if (data.totalCopies !== undefined && data.totalCopies < issued) {
      return res.status(400).json({
        error: 'Validation Error',
        details: [`totalCopies cannot be less than issued copies (${issued})`],
      })
    }
    Object.assign(existing, data)
    if (data.totalCopies !== undefined) {
      existing.availableCopies = data.totalCopies - issued
    }
    await existing.save()
    return res.status(200).json({ message: 'Book updated', data: formatBook(existing) })
  }

  const book = memoryStore.books.find((b) => String(b._id) === req.params.id)
  if (!book) {
    return res.status(404).json({ error: 'Not Found', message: 'Book not found' })
  }
  const issued = book.totalCopies - book.availableCopies
  if (data.totalCopies !== undefined && data.totalCopies < issued) {
    return res.status(400).json({
      error: 'Validation Error',
      details: [`totalCopies cannot be less than issued copies (${issued})`],
    })
  }
  Object.assign(book, data)
  if (data.totalCopies !== undefined) {
    book.availableCopies = data.totalCopies - issued
  }
  return res.status(200).json({ message: 'Book updated', data: formatBook(book) })
}

export async function deleteBook(req, res) {
  if (isMongoConnected()) {
    const active = await Issue.exists({ bookId: req.params.id, status: 'issued' })
    if (active) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Cannot delete a book with active borrowed copies',
      })
    }
    const deleted = await Book.findByIdAndDelete(req.params.id)
    if (!deleted) {
      return res.status(404).json({ error: 'Not Found', message: 'Book not found' })
    }
    return res.status(200).json({ message: 'Book deleted', data: formatBook(deleted) })
  }

  const idx = memoryStore.books.findIndex((b) => String(b._id) === req.params.id)
  if (idx === -1) {
    return res.status(404).json({ error: 'Not Found', message: 'Book not found' })
  }
  const hasActive = memoryStore.issues.some(
    (i) => String(i.bookId) === req.params.id && i.status === 'issued',
  )
  if (hasActive) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Cannot delete a book with active borrowed copies',
    })
  }
  const [removed] = memoryStore.books.splice(idx, 1)
  return res.status(200).json({ message: 'Book deleted', data: formatBook(removed) })
}

export async function reserveBook(req, res) {
  const book = isMongoConnected()
    ? await Book.findById(req.params.id)
    : memoryStore.books.find((b) => String(b._id) === req.params.id)

  if (!book) {
    return res.status(404).json({ error: 'Not Found', message: 'Book not found' })
  }

  if (!Array.isArray(memoryStore.reservations)) {
    memoryStore.reservations = []
  }

  const duplicate = memoryStore.reservations.some(
    (r) => r.bookId === String(book._id) && r.userId === req.user.id,
  )
  if (duplicate) {
    return res.status(409).json({
      error: 'Conflict',
      message: `You already have an active hold on "${book.title}"`,
    })
  }

  const reservation = {
    id: `res-${Date.now().toString(36)}`,
    bookId: String(book._id),
    bookTitle: book.title,
    userId: req.user.id,
    userName: req.user.name,
    reservedAt: new Date().toISOString(),
  }
  memoryStore.reservations.push(reservation)

  return res.status(201).json({
    message: `Hold placed for "${book.title}"`,
    data: reservation,
  })
}
