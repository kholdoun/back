import express from "express";
import {
  createFactureHandler,
  getFacture,
  updateFactureStatusHandler,
  checkNumeroFactureHandler,
  updateFacturePaymentMethodHandler,
} from "../controllers/factureController.js";

const router = express.Router();

router.post("/", createFactureHandler);
router.get("/:id", getFacture);
router.put("/:id/status", updateFactureStatusHandler);
router.get("/check-numero/:numero", checkNumeroFactureHandler);
router.put("/:id/payment-method", updateFacturePaymentMethodHandler);

export default router;