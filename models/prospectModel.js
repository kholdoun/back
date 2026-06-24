import pool from '../config/db.js';

// Nettoyage des données
const sanitize = (data = {}) => {
  return {
    nom: data.nom ?? null,
    prenom: data.prenom ?? null,
    email: data.email ?? null,
    telephone: data.telephone ?? null,
    source: data.source ?? null,
    statut: data.statut ?? 'nouveau',
    actionId: data.actionId ?? null,
    interet: data.interet ?? null,
    remarque: data.remarque ?? null
  };
};

// Créer un prospect
export const createProspect = async (data) => {
  const clean = sanitize(data);

  const [result] = await pool.execute(
    `INSERT INTO prospects
    (
      nom,
      prenom,
      email,
      telephone,
      source,
      statut,
      actionId,
      interet,
      remarque
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      clean.nom,
      clean.prenom,
      clean.email,
      clean.telephone,
      clean.source,
      clean.statut,
      clean.actionId,
      clean.interet,
      clean.remarque
    ]
  );

  const [rows] = await pool.execute(
    'SELECT * FROM prospects WHERE id = ?',
    [result.insertId]
  );

  return rows[0];
};

// Récupérer tous les prospects
export const getAllProspects = async () => {
  try {
    console.log("🔍 Model : Exécution de SELECT * FROM prospects");
    
    const [rows] = await pool.execute(
      'SELECT * FROM prospects ORDER BY created_at DESC'
    );

    console.log(`✅ Model : ${rows.length} lignes récupérées`);
    return rows;
  } catch (error) {
    console.error("❌ Erreur SQL dans getAllProspects:", error);
    throw error;
  }
};

// Mettre à jour un prospect
export const updateProspect = async (id, data) => {
  const clean = sanitize(data);

  const [result] = await pool.execute(
    `UPDATE prospects
     SET
       nom = ?,
       prenom = ?,
       email = ?,
       telephone = ?,
       source = ?,
       statut = ?,
       actionId = ?,
       interet = ?,
       remarque = ?,
       updated_at = NOW()
     WHERE id = ?`,
    [
      clean.nom,
      clean.prenom,
      clean.email,
      clean.telephone,
      clean.source,
      clean.statut,
      clean.actionId,
      clean.interet,
      clean.remarque,
      id
    ]
  );

  if (result.affectedRows === 0) {
    throw new Error('Prospect not found');
  }

  const [rows] = await pool.execute(
    'SELECT * FROM prospects WHERE id = ?',
    [id]
  );

  return rows[0];
};

// Mettre à jour uniquement le statut
export const updateProspectStatut = async (id, statut) => {
  const validStatuts = ['nouveau', 'interesse', 'contacte', 'inscrit', 'abonne'];

  if (!validStatuts.includes(statut)) {
    throw new Error('Statut invalide');
  }

  const [result] = await pool.execute(`
    UPDATE prospects 
    SET statut = ?, updated_at = NOW() 
    WHERE id = ?
  `, [statut, id]);

  if (result.affectedRows === 0) {
    throw new Error('Prospect not found');
  }

  const [rows] = await pool.execute('SELECT * FROM prospects WHERE id = ?', [id]);
  return rows[0];
};

// Mettre à jour uniquement l'action
export const updateProspectAction = async (id, actionId) => {
  const [result] = await pool.execute(
    `UPDATE prospects
     SET actionId = ?, updated_at = NOW()
     WHERE id = ?`,
    [actionId, id]
  );

  if (result.affectedRows === 0) {
    throw new Error('Prospect not found');
  }

  const [rows] = await pool.execute(
    'SELECT * FROM prospects WHERE id = ?',
    [id]
  );

  return rows[0];
};

// Supprimer un prospect
export const deleteProspect = async (id) => {
  const [result] = await pool.execute(
    'DELETE FROM prospects WHERE id = ?',
    [id]
  );

  if (result.affectedRows === 0) {
    throw new Error('Prospect not found');
  }

  return {
    message: 'Prospect deleted successfully'
  };
};

// Nombre total de prospects
export const getTotalProspects = async () => {
  const [rows] = await pool.execute(
    'SELECT COUNT(*) AS total FROM prospects'
  );

  return rows[0].total;
};

// Les 5 derniers prospects
export const getLastFiveProspects = async () => {
  const [rows] = await pool.execute(
    'SELECT * FROM prospects ORDER BY created_at DESC LIMIT 5'
  );

  return rows;
};

// Prospects avec actions
export const getProspectsWithActions = async () => {
  const [rows] = await pool.execute(`
    SELECT
      p.*,
      a.nom AS action_nom
    FROM prospects p
    LEFT JOIN actions a
      ON p.actionId = a.id
    ORDER BY p.created_at DESC
  `);

  return rows;
};