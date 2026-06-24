import { Router } from "express";
import { getModules, toggleModule } from "../controllers/moduleController.js";
import { authenticateToken, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getModules);
router.put("/", authenticateToken, requireRole("admin"), toggleModule);

export default router;
