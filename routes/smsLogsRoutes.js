// routes/smsLogsRoutes.js
import express from 'express';
import pool from '../config/db.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /api/sms-logs - Récupérer tous les SMS logs (admin only)
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        sl.id,
        sl.abonnement_id,
        sl.reminder_type,
        sl.sent_date,
        sl.contenu_sms,
        sl.created_at,
        a.nom AS adherent_nom,
        a.prenom AS adherent_prenom,
        a.phone AS adherent_phone,
        abn.date_debut,
        abn.date_fin
      FROM sms_logs sl
      LEFT JOIN abnmts abn ON sl.abonnement_id = abn.id
      LEFT JOIN adherents a ON abn.adherent_id = a.id
      ORDER BY sl.created_at DESC
    `);

    res.status(200).json({
      success: true,
      data: rows,
      total: rows.length
    });
  } catch (error) {
    console.error('Erreur dans GET /api/sms-logs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des logs SMS',
      error: error.message
    });
  }
});

export default router;
