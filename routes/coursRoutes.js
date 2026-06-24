import express from 'express';
import {
    createCours,
    getAllCours,
    getCoursById,
    updateCours,
    deleteCours,
    getCoursCount,
    fetchCoursNames
} from '../controllers/coursController.js';
import { authenticateToken, requireAdmin } from "../middleware/authMiddleware.js";


const router = express.Router();

// Routes pour les cours
router.post('/', authenticateToken, requireAdmin, createCours); // Créer un cours
router.get('/', authenticateToken, requireAdmin, getAllCours); // Obtenir tous les cours
router.get('/names', authenticateToken, requireAdmin, fetchCoursNames); // Obtenir les noms de tous les cours
router.get('/count', authenticateToken, requireAdmin, getCoursCount); // Obtenir le nombre total de cours
router.get('/:id', authenticateToken, requireAdmin, getCoursById); // Obtenir un cours par ID
router.put('/:id', authenticateToken, requireAdmin, updateCours); // Mettre à jour un cours
router.delete('/:id', authenticateToken, requireAdmin, deleteCours); // Supprimer un cours

export default router;