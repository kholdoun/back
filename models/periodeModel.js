import pool from '../config/db.js';

// Récupérer toutes les périodes
export const getPeriodes = async () => {
  const [rows] = await pool.query('SELECT * FROM periodes ORDER BY date_debut ASC');
  return rows;
};

// Récupérer une période par ID
export const getPeriodeById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM periodes WHERE id = ?', [id]);
  return rows[0];
};

// Créer une nouvelle période
export const createPeriode = async (periode) => {
  const { nom, date_debut, date_fin, status } = periode;
  const [result] = await pool.query(
    'INSERT INTO periodes (nom, date_debut, date_fin, status) VALUES (?, ?, ?, ?)',
    [nom, date_debut, date_fin, status || 'active']
  );
  return result.insertId;
};

// Mettre à jour une période
export const updatePeriodeModel = async (id, periode) => {
  const { nom, date_debut, date_fin, status } = periode;
  const [result] = await pool.query(
    'UPDATE periodes SET nom = ?, date_debut = ?, date_fin = ?, status = ? WHERE id = ?',
    [nom, date_debut, date_fin, status, id]
  );
  return result;
};

// Supprimer une période
export const deletePeriodeModel = async (id) => {
  const [result] = await pool.query('DELETE FROM periodes WHERE id = ?', [id]);
  return result;
};
