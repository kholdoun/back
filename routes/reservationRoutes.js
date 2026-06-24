import express from 'express';
import {
  addNewReservation,
  getAllReservation,
  updateReservationRes,
  deleteReservation,
  getReservationAdherents,
  updateAdherentPresence,
  getGroupPresenceStats,
  addDupliquer,
  getAllReservationsByName,
  // Nouvelles fonctions pour les versements
  createVersement,
  getVersementsByReservation,
  updateAvanceFromVersements,
  updateVersement,
  deleteVersement,
  getReservationCoaches,
  updateCoachPresence,
  getSynchronization,
  getLastThreeDaysReservationsByCoach,
  getAbonnementsForCoachRecentSessions
} from '../controllers/reservationController.js';
import { requireCoach } from '../middleware/authMiddleware.js';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
const router = express.Router();

// Routes existantes
router.post('/resNew', authenticateToken , addNewReservation);
router.get('/res', authenticateToken , getAllReservation);
router.post('/res/coach', authenticateToken , getLastThreeDaysReservationsByCoach);
router.post('/res/coach/abonnements', authenticateToken , getAbonnementsForCoachRecentSessions);
router.put('/res/:id', authenticateToken , updateReservationRes);
router.delete('/res/:id', authenticateToken , deleteReservation);
router.get('/resByName', authenticateToken , getAllReservationsByName);


// Nouvelles routes pour les versements
router.post('/versements', authenticateToken , createVersement);
router.get('/versements/:reservation_id', authenticateToken , getVersementsByReservation);
router.put('/versements/:id', authenticateToken , updateVersement); // NOUVELLE ROUTE
router.delete('/versements/:id', authenticateToken , deleteVersement); // NOUVELLE ROUTE
router.put('/res/:id/update-avance', authenticateToken , updateAvanceFromVersements);

// Routes pour la gestion des adhérents
router.put('/:reservationId/adherents/:adherentId/groupId/:groupId/courId/:courId', authenticateToken , updateAdherentPresence);
router.get('/:reservationId/adherents', authenticateToken , getReservationAdherents);

// Routes pour la gestion des coaches
router.put('/:reservationId/coaches/:coachesId/groupId/:groupId/courId/:courId', authenticateToken , updateCoachPresence);
router.get('/:reservationId/coaches', authenticateToken , getReservationCoaches);


router.get('/group/:groupId/cours/:courId/presences', authenticateToken , getGroupPresenceStats);
router.post('/dupliquer/:reservationId', authenticateToken , addDupliquer);

router.post('/synchronization' , authenticateToken , getSynchronization)


export default router;