import express from 'express';
import {
  fetchEmplacements,
  fetchEmplacementById,
  addEmplacement,
  updateEmplacement,
  deleteEmplacement,
  fetchEmplacementNames,
  fetchEmplacementTypes,
  fetchEmplacementWithCreneaux
} from '../controllers/emplacementController.js';
import { authenticateToken , requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', fetchEmplacements);
router.get('/names', fetchEmplacementNames);
router.get('/types', fetchEmplacementTypes);
router.get('/with-creneaux/:id', fetchEmplacementWithCreneaux);
router.get('/:id', fetchEmplacementById);
router.post('/', authenticateToken, requireAdmin , addEmplacement);
router.put('/:id', authenticateToken, requireAdmin , updateEmplacement);
router.delete('/:id', authenticateToken, requireAdmin , deleteEmplacement);

export default router;