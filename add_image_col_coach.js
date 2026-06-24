
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '96075806', // Hardcoded from previous success
  database: 'crm',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function addColumn() {
  try {
    // Check if column exists
    const [columns] = await pool.execute(
      "SELECT count(*) as count FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = 'crm' AND TABLE_NAME = 'coaches' AND COLUMN_NAME = 'image'"
    );

    if (columns[0].count > 0) {
      console.log('Column image already exists in coaches table.');
    } else {
      await pool.execute('ALTER TABLE coaches ADD COLUMN image LONGTEXT DEFAULT NULL');
      console.log('Column image added successfully to coaches table.');
    }

  } catch (err) {
    console.error('Error adding column:', err);
  } finally {
    process.exit();
  }
}

addColumn();
