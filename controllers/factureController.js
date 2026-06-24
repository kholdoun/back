import {
  createFacture,
  getFactureById,
  updateFactureStatus,
  checkNumeroFacture,
  updateFacturePaymentMethod,
} from '../models/factureModel.js';

export const createFactureHandler = async (req, res) => {
  try {
    const factureData = req.body;
    const result = await createFacture(factureData);
    res.status(201).json(result);
  } catch (err) {
    console.error('Error in createFactureHandler:', err.message);
    res.status(400).json({ message: err.message });
  }
};

export const getFacture = async (req, res) => {
  try {
    const facture = await getFactureById(req.params.id);
    res.status(200).json(facture);
  } catch (err) {
    console.error('Error in getFacture:', err.message);
    res.status(404).json({ message: err.message });
  }
};

export const updateFactureStatusHandler = async (req, res) => {
  try {
    const { statut } = req.body;
    await updateFactureStatus(req.params.id, statut);
    res.status(200).json({ message: 'Statut mis à jour' });
  } catch (err) {
    console.error('Error in updateFactureStatusHandler:', err.message);
    res.status(400).json({ message: err.message });
  }
};

export const checkNumeroFactureHandler = async (req, res) => {
  try {
    const { numero } = req.params;
    const result = await checkNumeroFacture(numero);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error in checkNumeroFactureHandler:', err.message);
    res.status(500).json({ message: err.message });
  }
};

export const updateFacturePaymentMethodHandler = async (req, res) => {
  try {
    const { mode_paiement } = req.body;
    await updateFacturePaymentMethod(req.params.id, mode_paiement);
    res.status(200).json({ message: 'Mode de paiement mis à jour' });
  } catch (err) {
    console.error('Error in updateFacturePaymentMethodHandler:', err.message);
    res.status(400).json({ message: err.message });
  }
};