import express from 'express';
import {
  fetchTypeDepenses,
  createTypeDepense,
  updateTypeDepense,
  deleteTypeDepense
} from '../controllers/typeDepensesController.js';

import { authenticateToken, requireAdmin, requireAdminOrCoach } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authenticateToken, requireAdminOrCoach, fetchTypeDepenses);
router.post('/', authenticateToken, requireAdmin, createTypeDepense);
router.put('/:id', authenticateToken, requireAdmin, updateTypeDepense);
router.delete('/:id', authenticateToken, requireAdmin, deleteTypeDepense);

export default router;
