import express from 'express';
import { addPayment, getCoachPayments, updatePayment, deletePayment } from '../controllers/paymentCoachController.js';
import { authenticateToken , requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authenticateToken, requireAdmin , addPayment);
router.get('/:coachId', authenticateToken, getCoachPayments);
router.put('/:paymentId', authenticateToken, requireAdmin, updatePayment);
router.delete('/:paymentId', authenticateToken, requireAdmin, deletePayment);

export default router;
