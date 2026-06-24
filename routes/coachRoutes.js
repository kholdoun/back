import express from 'express';
import {
  createCoach,
  getAllCoaches,
  getAllCoachNames,
  getCoachById,
  updateCoach,
  deleteCoach,
  getSalaireMensuel,
  getSeancesByMonth,
  findCoachByEmail,
  payerCoachParAdherent,
  getPaiementsCoachParAdherent
} from '../controllers/coachController.js';

import { authenticateToken, requireAdmin, requireAdminOrCoach } from '../middleware/authMiddleware.js';

const router = express.Router();

// Routes pour les coaches
router.post('/', authenticateToken, requireAdmin, createCoach);
router.get('/', authenticateToken, requireAdminOrCoach, getAllCoaches);
router.get('/names', authenticateToken, requireAdmin, getAllCoachNames);
router.get('/:id', authenticateToken, requireAdmin, getCoachById);
router.put('/:id', authenticateToken, requireAdmin, updateCoach);
router.delete('/:id', authenticateToken, requireAdmin, deleteCoach);
router.get('/:id/salaire/:annee/:mois', authenticateToken, requireAdmin, getSalaireMensuel);
router.get('/:id/seances/:annee', authenticateToken, requireAdmin, getSeancesByMonth);
router.post('/find-by-email', authenticateToken, findCoachByEmail);
router.post('/payer-adherent', authenticateToken, requireAdminOrCoach, payerCoachParAdherent); // Nouvelle route
router.get('/:coach_id/paiements/adherent/:adherent_id', authenticateToken, requireAdminOrCoach, getPaiementsCoachParAdherent);

export default router;