import pool from '../config/db.js';

async function main() {
  try {
    const [rows] = await pool.query('SELECT * FROM creneaux LIMIT 5');
    console.log("Sample creneaux rows:", rows);
    process.exit(0);
  } catch (error) {
    console.error("Failed to print creneaux:", error);
    process.exit(1);
  }
}
main();
