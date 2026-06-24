import express from 'express';
import {
  getAllProspects,
  createProspect,
  updateProspectStatut,
  deleteProspect,
} from '../controllers/prospectController.js';

const router = express.Router();

// Routes de base
router.get('/', getAllProspects);
router.post('/', createProspect);
router.delete('/:id', deleteProspect);

// Route essentielle pour le Drag & Drop
router.put('/:id/statut', updateProspectStatut);

export default router;