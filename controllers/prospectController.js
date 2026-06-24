import * as prospectModel from '../models/prospectModel.js';

// Créer un prospect
export const createProspect = async (req, res) => {
  try {
    console.log("BODY:", req.body);

    const newProspect = await prospectModel.createProspect(req.body);

    res.status(201).json(newProspect);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: err.message
    });
  }
};

// Récupérer tous les prospects
export const getAllProspects = async (req, res) => {
  try {
    console.log("📡 getAllProspects controller appelé");
    
    const prospects = await prospectModel.getAllProspects();
    
    console.log(`✅ ${prospects.length} prospects trouvés dans le model`);
    console.log("📊 Données envoyées au frontend :", prospects);

    res.status(200).json(prospects);
  } catch (err) {
    console.error("❌ Erreur dans getAllProspects :", err);
    res.status(500).json({ error: err.message });
  }
};

// Mettre à jour un prospect
export const updateProspect = async (req, res) => {
  try {
    const { id } = req.params;

    const updatedProspect = await prospectModel.updateProspect(
      id,
      req.body
    );

    res.status(200).json(updatedProspect);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: err.message
    });
  }
};

// Mettre à jour le statut (Drag & Drop)
export const updateProspectStatut = async (req, res) => {
  try {
    const { id } = req.params;
    const { statut } = req.body;

    console.log(`🔄 Mise à jour statut - ID: ${id}, Nouveau statut: ${statut}`);

    const updated = await prospectModel.updateProspectStatut(id, statut);

    console.log("✅ Statut mis à jour :", updated);
    res.status(200).json(updated);
  } catch (err) {
    console.error("❌ Erreur update statut:", err);
    res.status(500).json({ error: err.message });
  }
};

// Nombre total de prospects
export const getTotalProspects = async (req, res) => {
  try {
    const total = await prospectModel.getTotalProspects();

    res.status(200).json({
      total
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: err.message
    });
  }
};

// Les 5 derniers prospects
export const getLastFiveProspects = async (req, res) => {
  try {
    const prospects =
      await prospectModel.getLastFiveProspects();

    res.status(200).json(prospects);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: err.message
    });
  }
};

// Supprimer un prospect
export const deleteProspect = async (req, res) => {
  try {
    const { id } = req.params;

    const result =
      await prospectModel.deleteProspect(id);

    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: err.message
    });
  }
};

// Compatibilité si le frontend appelle encore cette route
export const updateProspectAction = async (req, res) => {
  try {
    res.status(200).json({
      message:
        "La gestion actionId n'est plus utilisée dans le modèle actuel."
    });
  } catch (err) {
    res.status(500).json({
      error: err.message
    });
  }
};

// Compatibilité si la route existe encore
export const getProspectsWithActions = async (req, res) => {
  try {
    const prospects =
      await prospectModel.getAllProspects();

    res.status(200).json(prospects);
  } catch (err) {
    res.status(500).json({
      error: err.message
    });
  }
};