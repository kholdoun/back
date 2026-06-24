import pool from '../config/db.js';

async function migrate() {
  try {
    console.log("Starting migration on 'creneaux' table...");

    // Check if the column jour_semaine already exists
    const [columns] = await pool.query("SHOW COLUMNS FROM `creneaux` LIKE 'jour_semaine'");
    if (columns.length > 0) {
      console.log("Column 'jour_semaine' already exists. Skipping add column.");
    } else {
      console.log("Adding column 'jour_semaine'...");
      await pool.query(`
        ALTER TABLE \`creneaux\` 
        ADD COLUMN \`jour_semaine\` enum('lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche') NOT NULL AFTER \`periode_id\`
      `);
      console.log("Column 'jour_semaine' added successfully.");
    }

    // Check if the unique constraint unique_creneau_jour already exists
    const [indexes] = await pool.query("SHOW INDEX FROM `creneaux` WHERE Key_name = 'unique_creneau_jour'");
    if (indexes.length > 0) {
      console.log("Unique constraint 'unique_creneau_jour' already exists. Skipping.");
    } else {
      console.log("Adding unique constraint 'unique_creneau_jour'...");
      await pool.query(`
        ALTER TABLE \`creneaux\` 
        ADD UNIQUE KEY \`unique_creneau_jour\` (\`emplacement_id\`, \`jour_semaine\`, \`heure_debut\`)
      `);
      console.log("Unique constraint 'unique_creneau_jour' added successfully.");
    }

    console.log("Migration completed successfully.");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

migrate();
