import pool from "../config/db.js";

async function main() {
  try {
    const [tables] = await pool.query("SHOW TABLES");
    console.log("=== ALL TABLES ===");
    console.log(tables.map(t => Object.values(t)[0]));

    // Check if table 'paiements' or 'paiement' exists
    const searchTerms = ['paiement', 'payment', 'installment', 'abnmts', 'avance'];
    for (const term of searchTerms) {
      const found = tables.filter(t => Object.values(t)[0].toLowerCase().includes(term));
      if (found.length > 0) {
        console.log(`\n=== FOUND TABLES FOR "${term}": ===`);
        for (const f of found) {
          const tableName = Object.values(f)[0];
          const [columns] = await pool.query(`DESCRIBE \`${tableName}\``);
          console.log(`Table: ${tableName}`, columns.map(c => `${c.Field} (${c.Type})`));
        }
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

main();
