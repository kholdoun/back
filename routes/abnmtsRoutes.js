import express from 'express';
import {
  createAbonnement,
  getAllAbonnements,
  getAbonnementById,
  updateAbonnement,
  deleteAbonnement,
  getAbonnementsByAdherent,
  getAbonnementsByCours,
  getAbonnementsByGroupe,
  checkAbonnementExists,
  getAbonnementsCount,
  getGroupesByCours,
  updatePaiement,
  getPaiementInfo,
  getPackDetails,
  getLastIdAbonnement,
  getAllAbonnementsNearExpiry,
  getAbonnementDetails, 
  addAdherentToAbonnement, 
  removeAdherentFromAbonnement,
  updateAbonnementAdherents,
  updateAbonnementPackCategorie,
  enregistrerVersement,
  getHistoriqueVersements,
  renewAbonnement,
  updateAbonnementInfo,
  updateVersement,
  updateAbonnementDetails,
  deleteVersement,
  getAbonnementsResteAPayer
} from '../controllers/abnmtsController.js';
import { authenticateToken, requireAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get('/reste/a-payer', authenticateToken, requireAdmin, getAbonnementsResteAPayer);

router.post('/enregistrer-versement', authenticateToken, requireAdmin,  enregistrerVersement);
router.get('/:abnmt_id/historique-versements', authenticateToken, requireAdmin, getHistoriqueVersements);
router.put('/versements/:versement_id', authenticateToken, requireAdmin,  updateVersement);
router.delete('/versements/:versement_id', authenticateToken, requireAdmin, deleteVersement);

// Récupérer les détails d'un abonnement avec ses adhérents, écoles et groupes
router.get('/abnms/:id/details', authenticateToken, requireAdmin, getAbonnementDetails);

// Ajouter un adhérent à un abonnement
router.post('/abnms/:id/adherents', authenticateToken, requireAdmin ,addAdherentToAbonnement);

// Supprimer un adhérent d'un abonnement
router.delete('/abnms/:id/adherents/:adherentId', authenticateToken, requireAdmin, removeAdherentFromAbonnement);

// Mettre à jour tous les adhérents d'un abonnement (remplacement complet)
router.put('/abnms/:id/adherents', authenticateToken, requireAdmin, updateAbonnementAdherents);

router.put('/abnms/:id/pack_categorie', authenticateToken, requireAdmin, updateAbonnementPackCategorie);

// Routes CRUD de base
router.post('/', authenticateToken, requireAdmin, createAbonnement);
router.post('/:id/renew', authenticateToken, requireAdmin, renewAbonnement);
router.get('/', authenticateToken, requireAdmin, getAllAbonnements);
router.get('/:id', authenticateToken, requireAdmin, getAbonnementById);
router.put('/:id', authenticateToken, requireAdmin, updateAbonnement);
router.delete('/:id', authenticateToken, requireAdmin, deleteAbonnement);


router.get('/pack/:id', authenticateToken, requireAdmin, getPackDetails);

router.get('/near_expiry/expiry', authenticateToken, requireAdmin, getAllAbonnementsNearExpiry);

// Routes spécifiques
router.get('/adherent/:adherent_id', authenticateToken, requireAdmin, getAbonnementsByAdherent);
router.get('/cours/:cours_id', authenticateToken, requireAdmin, getAbonnementsByCours);
router.get('/groupe/:groupe_id',  authenticateToken, requireAdmin , getAbonnementsByGroupe);
router.get('/exists/:adherent_id/:cours_id', authenticateToken, requireAdmin, checkAbonnementExists);
router.get('/count/total', authenticateToken, requireAdmin, getAbonnementsCount);

// Nouvelle route pour les groupes par cours
router.get('/groupes/ecole/:cours_id', authenticateToken, requireAdmin, getGroupesByCours);

router.put('/:id/paiement', authenticateToken, requireAdmin,  updatePaiement);

router.get('/:id/paiement-info', authenticateToken, requireAdmin, getPaiementInfo);

router.get('/abonnement/dernier-abonnement', authenticateToken, requireAdmin, getLastIdAbonnement);

router.patch('/:id/modify-info', authenticateToken, requireAdmin, updateAbonnementInfo);
router.put('/:id/details', authenticateToken, requireAdmin, updateAbonnementDetails);

export default router;