import express from 'express';
import {
  getAllPeriodes,
  fetchPeriodeById,
  addPeriode,
  updatePeriode,
  deletePeriode
} from '../controllers/periodeController.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authenticateToken, getAllPeriodes);
router.get('/:id', authenticateToken, fetchPeriodeById);
router.post('/', authenticateToken, requireAdmin, addPeriode);
router.put('/:id', authenticateToken, requireAdmin, updatePeriode);
router.delete('/:id', authenticateToken, requireAdmin, deletePeriode);

export default router;
