import pool from "../config/db.js";

async function main() {
  try {
    const tableName = 'historique_versements';
    const [columns] = await pool.query(`DESCRIBE \`${tableName}\``);
    console.log(`\n=== COLUMNS OF ${tableName} ===`);
    console.log(columns);
    
    // Select first 5 rows to see sample data
    const [rows] = await pool.query(`SELECT * FROM \`${tableName}\` LIMIT 5`);
    console.log(`\n=== SAMPLE ROWS OF ${tableName} ===`);
    console.log(rows);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

main();
