import pool from "../config/db.js";

async function main() {
  try {
    const [tables] = await pool.query("SHOW TABLES");
    console.log("=== TABLES ===");
    console.log(tables);

    for (const tableRow of tables) {
      const tableName = Object.values(tableRow)[0];
      const [columns] = await pool.query(`DESCRIBE \`${tableName}\``);
      console.log(`\n=== TABLE: ${tableName} ===`);
      console.log(columns.map(c => `${c.Field} (${c.Type})`));
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

main();
