
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

async function checkSessions() {

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'crm'
  });

  try {
    console.log('\n--- COACHES ---');
    const [coaches] = await connection.query('SELECT id, nom, prenom, email FROM coaches');
    console.table(coaches);

    if (coaches.length === 0) {
        console.log('No coaches found.');
        return;
    }

    console.log('\n--- SESSIONS PER COACH ---');
    for (const coach of coaches) {
        const [sessions] = await connection.execute(
            'SELECT COUNT(*) as count FROM reservation_coach WHERE coach_id = ?',
            [coach.id]
        );
        
        if (sessions[0].count > 0) {
            const [details] = await connection.execute(
                `SELECT rc.id, r.jour, r.creneau, rc.present 
                 FROM reservation_coach rc 
                 JOIN reservation r ON rc.reservation_id = r.id 
                 WHERE rc.coach_id = ? 
                 LIMIT 5`,
                [coach.id]
            );
            console.log('  First 5 sessions:');
            console.table(details);
        }
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await connection.end();
  }
}

checkSessions();
