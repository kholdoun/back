import db from '../config/db.js';

// Récupérer tous les types de dépenses
export const fetchTypeDepenses = async (req, res) => {
  try {
    const [types] = await db.execute('SELECT * FROM type_depenses ORDER BY nom ASC');
    res.status(200).json(types);
  } catch (error) {
    console.error('Erreur lors de la récupération des types de dépenses:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la récupération des types de dépenses' });
  }
};

// Créer un type de dépense
export const createTypeDepense = async (req, res) => {
  const { nom, description } = req.body;

  if (!nom || nom.trim() === '') {
    return res.status(400).json({ message: 'Le nom du type de dépense est requis' });
  }

  try {
    // Vérifier l'unicité du nom
    const [existing] = await db.execute('SELECT id FROM type_depenses WHERE nom = ?', [nom.trim()]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Un type de dépense avec ce nom existe déjà' });
    }

    const [result] = await db.execute(
      'INSERT INTO type_depenses (nom, description) VALUES (?, ?)',
      [nom.trim(), description ? description.trim() : null]
    );

    const [newType] = await db.execute('SELECT * FROM type_depenses WHERE id = ?', [result.insertId]);

    res.status(201).json({
      message: 'Type de dépense créé avec succès',
      typeDepense: newType[0]
    });
  } catch (error) {
    console.error('Erreur lors de la création du type de dépense:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Un type de dépense avec ce nom existe déjà' });
    }
    res.status(500).json({ message: 'Erreur serveur lors de la création du type de dépense' });
  }
};

// Modifier un type de dépense
export const updateTypeDepense = async (req, res) => {
  const { id } = req.params;
  const { nom, description } = req.body;

  if (!nom || nom.trim() === '') {
    return res.status(400).json({ message: 'Le nom du type de dépense est requis' });
  }

  try {
    // Vérifier que le type existe
    const [existing] = await db.execute('SELECT id FROM type_depenses WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Type de dépense non trouvé' });
    }

    // Vérifier l'unicité du nom (hors lui-même)
    const [duplicate] = await db.execute('SELECT id FROM type_depenses WHERE nom = ? AND id != ?', [nom.trim(), id]);
    if (duplicate.length > 0) {
      return res.status(409).json({ message: 'Un type de dépense avec ce nom existe déjà' });
    }

    await db.execute(
      'UPDATE type_depenses SET nom = ?, description = ? WHERE id = ?',
      [nom.trim(), description ? description.trim() : null, id]
    );

    const [updated] = await db.execute('SELECT * FROM type_depenses WHERE id = ?', [id]);

    res.status(200).json({
      message: 'Type de dépense modifié avec succès',
      typeDepense: updated[0]
    });
  } catch (error) {
    console.error('Erreur lors de la modification du type de dépense:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Un type de dépense avec ce nom existe déjà' });
    }
    res.status(500).json({ message: 'Erreur serveur lors de la modification du type de dépense' });
  }
};

// Supprimer un type de dépense
export const deleteTypeDepense = async (req, res) => {
  const { id } = req.params;

  try {
    // Vérifier que le type existe
    const [existing] = await db.execute('SELECT id FROM type_depenses WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Type de dépense non trouvé' });
    }

    // Mettre à null les dépenses liées avant suppression
    await db.execute('UPDATE depenses SET type_depense_id = NULL WHERE type_depense_id = ?', [id]);

    await db.execute('DELETE FROM type_depenses WHERE id = ?', [id]);

    res.status(200).json({ message: 'Type de dépense supprimé avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression du type de dépense:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la suppression du type de dépense' });
  }
};
