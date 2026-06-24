import pool from '../config/db.js';

// Récupérer tous les emplacements
export const getEmplacements = async () => {
  const [rows] = await pool.query('SELECT * FROM emplacements');
  return rows;
};

// Récupérer un emplacement par ID
export const getEmplacementById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM emplacements WHERE id = ?', [id]);
  return rows[0];
};

// Créer un nouvel emplacement
export const createEmplacement = async (emplacement) => {
  const { 
    nom, 
    tarif_seance, 
    status, 
    type, 
    nombre_terrains, 
    date_ouverture, 
    date_fermeture 
  } = emplacement;
  
  const [result] = await pool.query(
    `INSERT INTO emplacements 
    (nom, tarif_seance, status, type, nombre_terrains, date_ouverture, date_fermeture) 
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [nom, tarif_seance, status, type, nombre_terrains, date_ouverture, date_fermeture]
  );
  return result.insertId;
};

export const updateEmplacementModel = async (id, emplacement) => {
  const fields = [];
  const values = [];

  const allowedFields = ['nom', 'tarif_seance', 'status', 'type', 'nombre_terrains', 'date_ouverture', 'date_fermeture'];
  
  for (const field of allowedFields) {
    if (emplacement[field] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(emplacement[field]);
    }
  }

  if (fields.length === 0) return { affectedRows: 0 };

  values.push(id);

  const [result] = await pool.query(
    `UPDATE emplacements 
    SET ${fields.join(', ')} 
    WHERE id = ?`,
    values
  );
  return result;
};

// Supprimer un emplacement
export const deleteEmplacementModel = async (id) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Supprimer les créneaux associés
    await connection.query('DELETE FROM creneaux WHERE emplacement_id = ?', [id]);

    // 2. Supprimer les réservations associées
    await connection.query('DELETE FROM reservation WHERE idEmplacement = ?', [id]);
    
    // 3. Supprimer l'emplacement
    const [result] = await connection.query('DELETE FROM emplacements WHERE id = ?', [id]);
    
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Récupérer un emplacement par ID avec ses créneaux
export const getEmplacementWithCreneaux = async (id) => {
  const [emplacementRows] = await pool.query('SELECT * FROM emplacements WHERE id = ?', [id]);
  if (emplacementRows.length === 0) return null;

  const emplacement = emplacementRows[0];

  const [creneaux] = await pool.query(
    'SELECT id, periode_id, jour_semaine, heure_debut, heure_fin, tarif_seance FROM creneaux WHERE emplacement_id = ? ORDER BY jour_semaine ASC, heure_debut ASC',
    [id]
  );

  return { ...emplacement, creneaux };
};

// --- CRUD Créneaux ---

// Ajouter des créneaux en lot pour un emplacement
export const createCreneaux = async (emplacementId, creneaux) => {
  if (!creneaux || creneaux.length === 0) return;
  
  const values = creneaux.map(c => [
    emplacementId, 
    c.periode_id || null, 
    c.jour_semaine,
    c.heure_debut, 
    c.heure_fin, 
    c.tarif_seance !== undefined && c.tarif_seance !== null && c.tarif_seance !== '' ? parseFloat(c.tarif_seance) : null
  ]);
  await pool.query(
    'INSERT INTO creneaux (emplacement_id, periode_id, jour_semaine, heure_debut, heure_fin, tarif_seance) VALUES ?',
    [values]
  );
};

// Supprimer tous les créneaux d'un emplacement
export const deleteCreneauxByEmplacement = async (emplacementId) => {
  await pool.query('DELETE FROM creneaux WHERE emplacement_id = ?', [emplacementId]);
};

// Supprimer un créneau par ID
export const deleteCreneauById = async (id) => {
  const [result] = await pool.query('DELETE FROM creneaux WHERE id = ?', [id]);
  return result;
};

// Récupérer les noms de tous les emplacements
export const getEmplacementNames = async () => {
  const [rows] = await pool.query('SELECT nom FROM emplacements');
  return rows.map(row => row.nom);
};

// Récupérer les types uniques
export const getEmplacementTypes = async () => {
  const [rows] = await pool.query('SELECT DISTINCT type FROM emplacements');
  return rows.map(row => row.type);
};