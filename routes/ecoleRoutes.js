import express from 'express';
import {
  fetchEcoles,
  fetchEcoleById,
  addEcole,
  updateEcole,
  deleteEcole,
  fetchEcoleNames,
  fetchEcoleEmplacements,
  addEcoleEmplacements,
  updateEcoleEmplacements,
  fetchEcoleCoaches,
  addEcoleCoaches,
  updateEcoleCoaches
} from '../controllers/ecoleController.js';

import {authenticateToken , requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authenticateToken , fetchEcoles);
router.get('/names', authenticateToken , fetchEcoleNames);
router.get('/:id', authenticateToken , fetchEcoleById);
router.post('/', authenticateToken, requireAdmin , addEcole);
router.put('/:id', authenticateToken, requireAdmin , updateEcole);
router.delete('/:id', authenticateToken, requireAdmin , deleteEcole);
// Ajoutez ces nouvelles routes
router.get('/:id/emplacements', authenticateToken , fetchEcoleEmplacements);
router.post('/:id/emplacements', authenticateToken , requireAdmin , addEcoleEmplacements);
router.put('/:id/emplacements', authenticateToken , requireAdmin , updateEcoleEmplacements);
// Ajoutez ces nouvelles routes pour les coaches
router.get('/:id/coaches', authenticateToken , fetchEcoleCoaches);
router.post('/:id/coaches', authenticateToken , requireAdmin , addEcoleCoaches);
router.put('/:id/coaches', authenticateToken , requireAdmin , updateEcoleCoaches);

export default router;