// fix-sms-logs.js
import pool from './config/db.js';

async function fixSmsLogsTable() {
  try {
    console.log("🔧 Correction de la table sms_logs...");

    await pool.execute(`DROP TABLE IF EXISTS sms_logs`);
    console.log("   → Ancienne table supprimée");

    await pool.execute(`
      CREATE TABLE IF NOT EXISTS sms_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        abonnement_id INT NULL,
        reminder_type VARCHAR(50) NOT NULL,
        sent_date DATETIME NULL,
        contenu_sms TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log("✅ Table sms_logs créée avec succès !");
  } catch (error) {
    console.error("❌ Erreur:", error.message);
  } finally {
    process.exit(0);
  }
}

fixSmsLogsTable();