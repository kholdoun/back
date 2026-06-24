import express from 'express';
import {
  getEmployees,
  getEmployee,
  addEmployee,
  modifyEmployee,
  removeEmployee
} from '../controllers/employeeController.js';
import { authenticateToken , requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getEmployees);
router.get('/:id', getEmployee);
router.post('/', authenticateToken, requireAdmin , addEmployee);
router.put('/:id', authenticateToken, requireAdmin , modifyEmployee);
router.delete('/:id', authenticateToken, requireAdmin , removeEmployee);

export default router;
