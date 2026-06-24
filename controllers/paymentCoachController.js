import pool from "../config/db.js";

// Ajouter un paiement
export const addPayment = async (req, res) => {
  const { coach_id, montant, date_paiement, type_paiement, methode_paiement, details } = req.body;

  try {
    const query = `
      INSERT INTO payment_coach 
      (coach_id, montant, date_paiement, type_paiement, methode_paiement, details, statut)
      VALUES (?, ?, ?, ?, ?, ?, 'paye')
    `;
    
    await pool.query(query, [
      coach_id, 
      montant, 
      date_paiement || new Date(), 
      type_paiement || 'salaire', 
      methode_paiement || 'espece', 
      details || ''
    ]);

    res.status(201).json({ message: "Paiement ajouté avec succès" });
  } catch (error) {
    console.error("Erreur lors de l'ajout du paiement:", error);
    res.status(500).json({ error: "Erreur lors de l'ajout du paiement" });
  }
};

// Obtenir l'historique des paiements pour un coach avec les infos adhérent
export const getCoachPayments = async (req, res) => {
  const { coachId } = req.params;

  try {
    const query = `
      SELECT 
        pc.*,
        a.nom as adherent_nom,
        a.prenom as adherent_prenom,
        a.id as adherent_id
      FROM payment_coach pc
      LEFT JOIN adherents a ON pc.adherent_id = a.id
      WHERE pc.coach_id = ? 
      ORDER BY pc.date_paiement DESC
    `;
    
    const [rows] = await pool.query(query, [coachId]);
    res.status(200).json(rows);
  } catch (error) {
    console.error("Erreur lors de la récupération des paiements:", error);
    res.status(500).json({ error: "Erreur lors de la récupération des paiements" });
  }
};

// Mettre a jour un paiement
export const updatePayment = async (req, res) => {
  const { paymentId } = req.params;
  const { montant, date_paiement, type_paiement, methode_paiement, details } = req.body;

  if (!montant || parseFloat(montant) <= 0) {
    return res.status(400).json({ error: "Le montant doit etre superieur a 0" });
  }

  try {
    const query = `
      UPDATE payment_coach
      SET montant = ?,
          date_paiement = ?,
          type_paiement = ?,
          methode_paiement = ?,
          details = ?
      WHERE id = ?
    `;

    const [result] = await pool.query(query, [
      montant,
      date_paiement || new Date(),
      type_paiement || 'salaire',
      methode_paiement || 'espece',
      details || '',
      paymentId
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Paiement non trouve" });
    }

    res.status(200).json({ message: "Paiement mis a jour avec succes" });
  } catch (error) {
    console.error("Erreur lors de la mise a jour du paiement:", error);
    res.status(500).json({ error: "Erreur lors de la mise a jour du paiement" });
  }
};

// Supprimer un paiement
export const deletePayment = async (req, res) => {
  const { paymentId } = req.params;

  try {
    const [result] = await pool.query(
      "DELETE FROM payment_coach WHERE id = ?",
      [paymentId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Paiement non trouve" });
    }

    res.status(200).json({ message: "Paiement supprime avec succes" });
  } catch (error) {
    console.error("Erreur lors de la suppression du paiement:", error);
    res.status(500).json({ error: "Erreur lors de la suppression du paiement" });
  }
};
