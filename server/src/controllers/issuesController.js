import { isMongoConnected, memoryStore } from '../config/db.js'
import { Book } from '../models/Book.js'
import { Issue } from '../models/Issue.js'

const DAILY_FINE_INR = 10

function formatIssue(doc) {
  const refDate =
    doc.status === 'returned' && doc.returnedAt
      ? new Date(doc.returnedAt).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  const overdueDays =
    refDate > doc.dueDate
      ? Math.max(0, Math.floor((Date.parse(refDate) - Date.parse(doc.dueDate)) / 86400000))
      : 0

  return {
    id: String(doc._id),
    bookId: String(doc.bookId),
    bookTitle: doc.bookTitle,
    userId: doc.userId ? String(doc.userId) : null,
    studentName: doc.studentName,
    studentId: doc.studentId,
    issuedAt: doc.issuedAt,
    dueDate: doc.dueDate,
    returnedAt: doc.returnedAt || null,
    status: doc.status,
    overdue: doc.status === 'issued' && overdueDays > 0,
    fineAmount: overdueDays * DAILY_FINE_INR,
  }
}

export async function listIssues(req, res) {
  let items = isMongoConnected()
    ? (await Issue.find().sort({ issuedAt: -1 }).lean()).map(formatIssue)
    : [...memoryStore.issues]
        .sort((a, b) => String(b.issuedAt).localeCompare(String(a.issuedAt)))
        .map(formatIssue)

  if (req.user.role !== 'librarian') {
    items = items.filter(
      (i) =>
        i.userId === req.user.id ||
        (req.user.studentId && i.studentId === req.user.studentId),
    )
  }

  const activeCount = items.filter((i) => i.status === 'issued').length
  const totalPendingFine = items
    .filter((i) => i.status === 'issued')
    .reduce((sum, i) => sum + i.fineAmount, 0)

  return res.status(200).json({
    data: items,
    summary: {
      activeCount,
      maxAllowed: 3,
      remainingQuota: Math.max(0, 3 - activeCount),
      totalPendingFine,
    },
  })
}

export async function createIssue(req, res) {
  const { bookId, studentName, studentId, dueDate } = req.body || {}
  if (typeof bookId !== 'string' || !bookId.trim()) {
    return res.status(400).json({
      error: 'Validation Error',
      details: ['bookId is required'],
    })
  }

  const borrowerName =
    req.user.role === 'librarian' && typeof studentName === 'string' && studentName.trim()
      ? studentName.trim()
      : req.user.name
  const borrowerId =
    req.user.role === 'librarian' && typeof studentId === 'string' && studentId.trim()
      ? studentId.trim().toUpperCase()
      : req.user.studentId || 'STU-SELF'
  const finalDueDate =
    typeof dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dueDate)
      ? dueDate
      : new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)

  if (isMongoConnected()) {
    const book = await Book.findById(bookId)
    if (!book) {
      return res.status(404).json({ error: 'Not Found', message: 'Book not found' })
    }
    if (book.availableCopies < 1) {
      return res.status(409).json({ error: 'Conflict', message: 'No copies available' })
    }
    book.availableCopies -= 1
    await book.save()

    const issue = await Issue.create({
      bookId: book._id,
      bookTitle: book.title,
      userId: req.user.id,
      studentName: borrowerName,
      studentId: borrowerId,
      dueDate: finalDueDate,
      status: 'issued',
    })
    return res.status(201).json({ message: 'Book issued', data: formatIssue(issue) })
  }

  const book = memoryStore.books.find((b) => String(b._id) === bookId)
  if (!book) {
    return res.status(404).json({ error: 'Not Found', message: 'Book not found' })
  }
  if (book.availableCopies < 1) {
    return res.status(409).json({ error: 'Conflict', message: 'No copies available' })
  }
  book.availableCopies -= 1

  const issue = {
    _id: `iss-${Date.now().toString(36)}`,
    bookId: book._id,
    bookTitle: book.title,
    userId: req.user.id,
    studentName: borrowerName,
    studentId: borrowerId,
    issuedAt: new Date().toISOString(),
    dueDate: finalDueDate,
    returnedAt: null,
    status: 'issued',
  }
  memoryStore.issues.unshift(issue)
  return res.status(201).json({ message: 'Book issued', data: formatIssue(issue) })
}

export async function returnIssue(req, res) {
  if (isMongoConnected()) {
    const issue = await Issue.findById(req.params.id)
    if (!issue) {
      return res.status(404).json({ error: 'Not Found', message: 'Issue not found' })
    }
    if (
      req.user.role !== 'librarian' &&
      String(issue.userId) !== req.user.id &&
      issue.studentId !== req.user.studentId
    ) {
      return res.status(403).json({ error: 'Forbidden', message: 'Cannot return another student’s book' })
    }
    if (issue.status === 'returned') {
      return res.status(409).json({ error: 'Conflict', message: 'Already returned' })
    }
    issue.status = 'returned'
    issue.returnedAt = new Date()
    await issue.save()

    const book = await Book.findById(issue.bookId)
    if (book && book.availableCopies < book.totalCopies) {
      book.availableCopies += 1
      await book.save()
    }
    return res.status(200).json({ message: 'Book returned', data: formatIssue(issue) })
  }

  const issue = memoryStore.issues.find((i) => String(i._id) === req.params.id)
  if (!issue) {
    return res.status(404).json({ error: 'Not Found', message: 'Issue not found' })
  }
  if (
    req.user.role !== 'librarian' &&
    String(issue.userId) !== req.user.id &&
    issue.studentId !== req.user.studentId
  ) {
    return res.status(403).json({ error: 'Forbidden', message: 'Cannot return another student’s book' })
  }
  if (issue.status === 'returned') {
    return res.status(409).json({ error: 'Conflict', message: 'Already returned' })
  }
  issue.status = 'returned'
  issue.returnedAt = new Date().toISOString()

  const book = memoryStore.books.find((b) => String(b._id) === String(issue.bookId))
  if (book && book.availableCopies < book.totalCopies) {
    book.availableCopies += 1
  }
  return res.status(200).json({ message: 'Book returned', data: formatIssue(issue) })
}
