import express from "express";
import {
  createPerformance,
  getPerformancesByAdherent,
  updatePerformance,
  deletePerformance,
  getPerformanceById,
  getAllPerformances,
  getLatestPerformance
} from "../controllers/performencesController.js";
import { authenticateToken , requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post("/", authenticateToken , createPerformance);
router.get("/adherent/:adherent_id", authenticateToken, getPerformancesByAdherent);
router.get("/latest/:adherent_id", authenticateToken, getLatestPerformance); // Nouvelle route pour la dernière performance
router.get("/:id", authenticateToken, getPerformanceById);
router.get("/", authenticateToken, getAllPerformances);
router.put("/:id", authenticateToken, updatePerformance);
router.delete("/:id", authenticateToken, deletePerformance);

export default router;