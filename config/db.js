// config/db.js
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Charger les variables d'environnement correctement
const envFile = process.env.NODE_ENV === 'production' 
  ? '.env.production' 
  : '.env.development';

dotenv.config({ 
  path: path.resolve(__dirname, '..', envFile) 
});

console.log(`📡 Tentative de connexion à la base : ${process.env.DB_NAME || 'Non définie'}`);

// Configuration du pool MySQL
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'u542033422_demo',
    waitForConnections: true,
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT) || 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    connectTimeout: 10000
});

// Test de connexion immédiat
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Connexion à MySQL réussie !');
    console.log(`   Base de données : ${process.env.DB_NAME}`);
    connection.release();
  } catch (err) {
    console.error('❌ ÉCHEC DE CONNEXION À LA BASE DE DONNÉES');
    console.error('Erreur:', err.message);
    console.error('\nVérifie ton fichier .env.development :');
    console.error('- DB_NAME doit être u542033422_demo');
    console.error('- DB_PASSWORD doit être correct');
    process.exit(1);
  }
})();

export default pool;