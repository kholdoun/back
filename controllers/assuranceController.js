import Assurance from '../models/assuranceModel.js';

export const createAssurance = async (req, res) => {
    try {
        const { 
            adherent_id, 
            montant, 
            date_debut, 
            date_expiration, 
            date_encasement,
            remarque,
            type_paiement_verse,
            banque,
            numero_compte,
            details_paiement
        } = req.body;
        
        if (!adherent_id) {
            return res.status(400).json({ message: "L'ID de l'adhérent est requis" });
        }

        if (!montant) {
            return res.status(400).json({ message: "Le montant est requis" });
        }

        const id = await Assurance.create(
            adherent_id,
            montant,
            date_debut,
            date_expiration,
            date_encasement,
            remarque,
            type_paiement_verse,
            banque,
            numero_compte,
            details_paiement
        );
        
        res.status(201).json({ 
            message: 'Assurance ajoutée avec succès', 
            id, 
            assurance: { 
                id, 
                adherent_id, 
                montant, 
                date_debut, 
                date_expiration,
                date_encasement,
                remarque,
                type_paiement_verse,
                banque,
                numero_compte,
                details_paiement
            } 
        });
    } catch (error) {
        console.error('Erreur createAssurance:', error);
        res.status(500).json({ message: error.message });
    }
};

export const updateAssurance = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            montant,
            date_debut,
            date_expiration,
            date_encasement,
            remarque,
            type_paiement_verse,
            banque,
            numero_compte,
            details_paiement
        } = req.body;

        const fields = {};
        if (montant !== undefined) fields.montant = montant;
        if (date_debut !== undefined) fields.date_debut = date_debut;
        if (date_expiration !== undefined) fields.date_expiration = date_expiration;
        if (date_encasement !== undefined) fields.date_encasement = date_encasement;
        if (remarque !== undefined) fields.remarque = remarque;
        if (type_paiement_verse !== undefined) fields.type_paiement_verse = type_paiement_verse;
        if (banque !== undefined) fields.banque = banque;
        if (numero_compte !== undefined) fields.numero_compte = numero_compte;
        if (details_paiement !== undefined) fields.details_paiement = details_paiement;

        const affected = await Assurance.update(id, fields);
        if (affected === 0) return res.status(404).json({ message: 'Assurance non trouvée' });
        res.status(200).json({ message: 'Assurance mise à jour' });
    } catch (error) {
        console.error('Erreur updateAssurance:', error);
        res.status(500).json({ message: error.message });
    }
};

export const getAssurancesByAdherent = async (req, res) => {
    try {
        const { adherent_id } = req.params;
        const assurances = await Assurance.getByAdherentId(adherent_id);
        res.status(200).json(assurances);
    } catch (error) {
        console.error('Erreur getAssurances:', error);
        res.status(500).json({ message: error.message });
    }
};

export const getLatestAssuranceByAdherent = async (req, res) => {
    try {
        const { adherent_id } = req.params;
        const assurances = await Assurance.getByAdherentId(adherent_id);
        const latest = assurances.length > 0 ? assurances[0] : null;
        res.status(200).json(latest);
    } catch (error) {
        console.error('Erreur getLatestAssurance:', error);
        res.status(500).json({ message: error.message });
    }
};

export const deleteAssurance = async (req, res) => {
    try {
        const { id } = req.params;
        const affectedRows = await Assurance.delete(id);
        if (affectedRows === 0) {
            return res.status(404).json({ message: "Assurance non trouvée" });
        }
        res.status(200).json({ message: "Assurance supprimée" });
    } catch (error) {
        console.error('Erreur deleteAssurance:', error);
        res.status(500).json({ message: error.message });
    }
};
