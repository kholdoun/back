import {
  getPeriodes,
  getPeriodeById,
  createPeriode,
  updatePeriodeModel,
  deletePeriodeModel
} from '../models/periodeModel.js';

// Récupérer toutes les périodes
export const getAllPeriodes = async (req, res) => {
  try {
    const periodes = await getPeriodes();
    res.json(periodes);
  } catch (error) {
    console.error('Erreur getPeriodes:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des périodes' });
  }
};

// Récupérer une période par ID
export const fetchPeriodeById = async (req, res) => {
  try {
    const { id } = req.params;
    const periode = await getPeriodeById(id);
    if (!periode) {
      return res.status(404).json({ error: 'Période non trouvée' });
    }
    res.json(periode);
  } catch (error) {
    console.error('Erreur getPeriodeById:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération de la période' });
  }
};

// Créer une nouvelle période
export const addPeriode = async (req, res) => {
  try {
    const { nom, date_debut, date_fin, status } = req.body;
    if (!nom || !date_debut || !date_fin) {
      return res.status(400).json({ error: 'Nom, date de début et date de fin sont obligatoires' });
    }
    const newId = await createPeriode({ nom, date_debut, date_fin, status });
    res.status(201).json({ id: newId, message: 'Période créée avec succès' });
  } catch (error) {
    console.error('Erreur createPeriode:', error);
    res.status(500).json({ error: 'Erreur lors de la création de la période' });
  }
};

// Mettre à jour une période
export const updatePeriode = async (req, res) => {
  try {
    const { id } = req.params;
    const { nom, date_debut, date_fin, status } = req.body;
    if (!nom || !date_debut || !date_fin) {
      return res.status(400).json({ error: 'Nom, date de début et date de fin sont obligatoires' });
    }
    const result = await updatePeriodeModel(id, { nom, date_debut, date_fin, status });
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Période non trouvée' });
    }
    res.json({ message: 'Période mise à jour avec succès' });
  } catch (error) {
    console.error('Erreur updatePeriode:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour de la période' });
  }
};

// Supprimer une période
export const deletePeriode = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await deletePeriodeModel(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Période non trouvée' });
    }
    res.json({ message: 'Période supprimée avec succès' });
  } catch (error) {
    console.error('Erreur deletePeriode:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression de la période' });
  }
};
