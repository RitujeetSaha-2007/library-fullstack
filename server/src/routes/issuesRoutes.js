import { Router } from 'express'
import {
  createIssue,
  listIssues,
  returnIssue,
} from '../controllers/issuesController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, listIssues)
router.post('/', requireAuth, createIssue)
router.patch('/:id/return', requireAuth, returnIssue)

export default router
