import express from 'express';
import {
   getAbnmtsPrint
} from '../controllers/abnmtsPrintController.js';
import { authenticateToken , requireAdmin} from "../middleware/authMiddleware.js";

const router = express.Router();

// Routes CRUD de base
router.get('/:id', authenticateToken, requireAdmin,   getAbnmtsPrint);


export default router;