import express from 'express';
import {getAllPresenceByAdherentId , getPresenceStats} from '../controllers/presenceController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/adherent/:idAdherent', authenticateToken, getAllPresenceByAdherentId);
router.get('/adherent/:idAdherent/stats', authenticateToken, getPresenceStats);

export default router;