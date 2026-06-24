import express from 'express';
import {
    getCommentairesByAdherent,
    createCommentaire,
    updateCommentaire,
    deleteCommentaire,
    getStatsAdherent
} from '../controllers/suivieController.js';
import { authenticateToken  } from '../middleware/authMiddleware.js';

const router = express.Router();

// Routes pour les commentaires
router.get('/adherent/:id_adherent', authenticateToken , getCommentairesByAdherent); // GET tous les commentaires d'un adhérent
router.get('/stats/:id_adherent', authenticateToken , getStatsAdherent); // GET stats de suivi d'un adhérent
router.post('/', authenticateToken , createCommentaire); // POST créer un commentaire
router.put('/:id', authenticateToken , updateCommentaire); // PUT mettre à jour un commentaire
router.delete('/:id', authenticateToken , deleteCommentaire); // DELETE supprimer un commentaire

export default router;