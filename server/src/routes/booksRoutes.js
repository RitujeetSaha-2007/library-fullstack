import { Router } from 'express'
import {
  createBook,
  deleteBook,
  listBooks,
  reserveBook,
  updateBook,
} from '../controllers/booksController.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/', listBooks)
router.post('/', requireAuth, requireRole('librarian'), createBook)
router.post('/:id/reserve', requireAuth, reserveBook)
router.patch('/:id', requireAuth, requireRole('librarian'), updateBook)
router.delete('/:id', requireAuth, requireRole('librarian'), deleteBook)

export default router
