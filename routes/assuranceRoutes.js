import express from 'express';
import { createAssurance, getAssurancesByAdherent, getLatestAssuranceByAdherent, deleteAssurance, updateAssurance } from '../controllers/assuranceController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authenticateToken, createAssurance);
router.get('/adherent/:adherent_id', authenticateToken, getAssurancesByAdherent);
router.get('/adherent/:adherent_id/latest', authenticateToken, getLatestAssuranceByAdherent);
router.delete('/:id', authenticateToken, deleteAssurance);
router.put('/:id', authenticateToken, updateAssurance);

export default router;
