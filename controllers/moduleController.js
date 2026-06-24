import * as moduleModel from "../models/moduleModel.js";

export const getModules = async (req, res) => {
  try {
    const modules = await moduleModel.getModules();
    res.status(200).json(modules);
  } catch (err) {
    console.error("Erreur getModules:", err);
    res.status(500).json({ error: "Erreur lors du chargement des modules" });
  }
};

export const toggleModule = async (req, res) => {
  try {
    const { nom, actif } = req.body;
    if (!nom) return res.status(400).json({ error: "Le champ 'nom' est requis" });
    const result = await moduleModel.updateModule(nom, actif);
    res.status(200).json(result);
  } catch (err) {
    console.error("Erreur toggleModule:", err);
    res.status(500).json({ error: "Erreur lors de la mise à jour du module" });
  }
};
