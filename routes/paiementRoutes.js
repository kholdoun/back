import express from 'express';
import {
    getAllPaiement,
    addPaiement
} from '../controllers/paiementController.js';
import { authenticateToken , requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/historique/:idAdherent', authenticateToken, getAllPaiement);
router.post('/ajouter', authenticateToken, requireAdmin , addPaiement);

export default router;