// versementsRoutes.js
import express from 'express';
import { getAllVersements, getVersementsStats } from '../controllers/versementsController.js';
import { authenticateToken , requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Route pour tous les versements avec détails
router.get('/', authenticateToken , requireAdmin , getAllVersements);

// Route pour les statistiques uniquement (plus légère)
router.get('/stats', authenticateToken , requireAdmin , getVersementsStats);

export default router;