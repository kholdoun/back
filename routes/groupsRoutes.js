import express from 'express';
import {
  createGroup,
  getAllGroups,
  getGroupById,
  updateGroup,
  deleteGroup,
  updateGroupCoaches,
  updateGroupAdherents,
  updateGroupEmplacements,
  getGroupAttendance
} from '../controllers/groupsController.js';
import { authenticateToken , requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// CRUD Groupes
router.post('/', authenticateToken, requireAdmin , createGroup);
router.get('/', getAllGroups);
router.get('/:id', getGroupById);
router.put('/:id', authenticateToken, requireAdmin , updateGroup);
router.delete('/:id', authenticateToken, requireAdmin , deleteGroup);

// Route spécifique pour mettre à jour les coaches d'un groupe
router.put('/:id/coaches', authenticateToken, requireAdmin , updateGroupCoaches);

// Gestion des adhérents
router.put('/:id/adherents', authenticateToken, requireAdmin , updateGroupAdherents);

// Gestion des emplacements
router.put('/:id/emplacements', authenticateToken, requireAdmin , updateGroupEmplacements);

// Liste de présence
router.get('/:id/attendance', authenticateToken, getGroupAttendance);

export default router;