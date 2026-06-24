import pool from "../config/db.js";



const generateInvoiceNumber = () => {
  const today = new Date();
  const dateStr = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`; // Fixed template literal syntax
  const randomNum = Math.floor(100 + Math.random() * 900);
  return `INV-${dateStr}-${randomNum}`; // Fixed template literal syntax
};


export const createFacture = async (data) => {

  try {
    const {
      numero_facture = generateInvoiceNumber(),
      montant_ht,
      montant_tva,
      montant_total,
      taux_tva,
      date_creation,
      date_echeance,
      statut,
      mode_paiement,
      description,
      reservationIds = [],
      abonnementId,
      seanceId,
    } = data;

    if (!numero_facture || !montant_ht || !montant_tva || !montant_total || !taux_tva) {
      throw new Error("Les champs obligatoires (numero_facture, montant_ht, montant_tva, montant_total, taux_tva) sont requis");
    }
    if (typeof numero_facture !== 'string' || numero_facture.trim() === '') {
      throw new Error("Le numéro de facture doit être une chaîne non vide");
    }

    const [existing] = await pool.query(
      `SELECT id FROM factures WHERE numero_facture = ?`,
      [numero_facture]
    );
    if (existing.length > 0) {
      throw new Error("Le numéro de facture existe déjà");
    }

    const [result] = await pool.query(
      `INSERT INTO factures (
        numero_facture, montant_ht, montant_tva, montant_total,
        taux_tva, date_creation, date_echeance, statut, mode_paiement, description, chemin_pdf
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        numero_facture,
        montant_ht,
        montant_tva,
        montant_total,
        taux_tva,
        date_creation || new Date(),
        date_echeance || null,
        statut || "en attente",
        mode_paiement || "non défini",
        description || null,
        ''
      ]
    );
    const factureId = result.insertId;

    let reservations = [];
    let abonnement = null;
    let seance = null;
    let adherent_nom = null;

    if (reservationIds.length > 0) {
      await pool.query(
        `UPDATE reservations SET factureId = ? WHERE id IN (?)`,
        [factureId, reservationIds]
      );
      try {
        const [reservationRows] = await pool.query(
          `SELECT r.id, r.date, r.start_time, r.end_time, r.status, r.factureId, r.adherentId, 
                  r.clientName, r.prix, r.emplacementId, r.montant_total, r.date_creation, 
                  r.date_echeance, r.facture_statut, e.nom AS emplacement_nom, 
                  CONCAT(a.prenom, ' ', a.nom) AS adherent_nom
           FROM reservations r
           LEFT JOIN emplacements e ON r.emplacementId = e.id
           LEFT JOIN adherents a ON r.adherentId = a.id
           WHERE r.factureId = ?`,
          [factureId]
        );
        reservations = reservationRows;

        if (reservations.length > 0) {
          adherent_nom = reservations[0].adherent_nom || reservations[0].clientName || null;
        }
      } catch (err) {
        console.error('Error fetching reservations for PDF in createFacture:', err);
      }
    }

    if (abonnementId) {
      await pool.query(
        `UPDATE abonnements SET factureId = ? WHERE id = ?`,
        [factureId, abonnementId]
      );
      try {
        const [abonnementRows] = await pool.query(
          `SELECT ab.id, ab.packId, ab.prix, ab.nbseances, ab.date_debut, ab.date_fin, 
                  p.nom AS pack_nom, 
                  GROUP_CONCAT(CONCAT(a.prenom, ' ', a.nom)) AS adherent_nom, 
                  GROUP_CONCAT(c.nom) AS cursus_nom, 
                  GROUP_CONCAT(CONCAT(a.prenom, ' ', a.nom)) AS adherent_names
           FROM abonnements ab
           LEFT JOIN packs p ON ab.packId = p.id
           LEFT JOIN abonnement_adherent aa ON ab.id = aa.abonnementId
           LEFT JOIN adherents a ON aa.adherentId = a.id
           LEFT JOIN abonnements_cours ac ON ab.id = ac.abonnementId
           LEFT JOIN cours c ON ac.coursId = c.id
           WHERE ab.id = ?
           GROUP BY ab.id`,
          [abonnementId]
        );
        if (abonnementRows.length > 0) {
          abonnement = abonnementRows[0];
          abonnement.cursus_nom = abonnement.cursus_nom ? abonnement.cursus_nom.split(',') : [];
          abonnement.adherent_names = abonnement.adherent_names ? abonnement.adherent_names.split(',') : [];
          if (!adherent_nom) {
            adherent_nom = abonnement.adherent_nom ? abonnement.adherent_nom.split(', ')[0] : null;
          }
        }
      } catch (err) {
        console.error('Error fetching abonnement for PDF in createFacture:', err);
      }
    }

    if (seanceId) {
      await pool.query(
        `UPDATE seances SET factureId = ? WHERE id = ?`,
        [factureId, seanceId]
      );
      try {
        const [seanceRows] = await pool.query(
          `SELECT s.id, s.nom, s.dateSeance, s.heureDebut, s.heureFin, s.prix, s.statut,
                  c.nom AS cours_nom, co.nom AS coach_nom, e.nom AS emplacement_nom, 
                  CONCAT(a.prenom, ' ', a.nom) AS adherent_nom
           FROM seances s
           LEFT JOIN cours c ON s.coursId = c.id
           LEFT JOIN coaches co ON s.coachId = co.id
           LEFT JOIN emplacements e ON s.emplacementId = e.id
           LEFT JOIN adherents a ON s.adherentId = a.id
           WHERE s.id = ?`,
          [seanceId]
        );
        if (seanceRows.length > 0) {
          seance = seanceRows[0];
          if (!adherent_nom) {
            adherent_nom = seance.adherent_nom;
          }
        }
      } catch (err) {
        console.error('Error fetching seance for PDF in createFacture:', err);
      }
    }



    return {
      facture_id: factureId,
      numero_facture,
      montant_ht,
      montant_tva,
      montant_total,
      taux_tva,
      date_creation: date_creation || new Date(),
      date_echeance,
      statut: statut || "en attente",
      mode_paiement: mode_paiement || "non défini",
      description,
      chemin_pdf: '',
    };
  } catch (err) {
    console.error("Error in createFacture:", err.message);
    throw err;
  }
};

export const getFactureById = async (id) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM factures WHERE id = ?`,
      [id]
    );
    if (rows.length === 0) {
      throw new Error("Facture introuvable");
    }
    const facture = rows[0];
    return {
      ...facture,
      montant_ht: Number(facture.montant_ht),
      montant_tva: Number(facture.montant_tva),
      montant_total: Number(facture.montant_total),
      taux_tva: Number(facture.taux_tva),
    };
  } catch (err) {
    console.error(`Error in getFactureById for id ${id}:`, err.message); // Fixed template literal syntax
    throw err;
  }
};

export const updateFactureStatus = async (id, statut) => {

  try {
    const validStatuses = ["payée", "impayée", "en attente"];
    if (!validStatuses.includes(statut)) {
      throw new Error("Statut invalide");
    }
    const [result] = await pool.query(
      `UPDATE factures SET statut = ? WHERE id = ?`,
      [statut, id]
    );
    if (result.affectedRows === 0) {
      throw new Error("Facture introuvable");
    }

    const [factureRows] = await pool.query(`SELECT * FROM factures WHERE id = ?`, [id]);
    if (factureRows.length === 0) {
      throw new Error("Facture introuvable après mise à jour");
    }
    const facture = factureRows[0];
    if (!facture.numero_facture || typeof facture.numero_facture !== 'string') {
      console.error('Invalid numero_facture in database for id:', id, facture.numero_facture);
      throw new Error("Numéro de facture invalide dans la base de données");
    }



  } catch (err) {
    console.error(`Error in updateFactureStatus for id ${id}:`, err.message); // Fixed template literal syntax
    throw err;
  }
};

export const checkNumeroFacture = async (numero_facture) => {
  try {
    if (!numero_facture || typeof numero_facture !== 'string') {
      throw new Error("Numéro de facture invalide");
    }
    const [rows] = await pool.query(
      `SELECT id FROM factures WHERE numero_facture = ?`,
      [numero_facture]
    );
    return { exists: rows.length > 0 };
  } catch (err) {
    console.error(`Error in checkNumeroFacture for numero_facture ${numero_facture}:`, err.message); // Fixed template literal syntax
    throw err;
  }
};

export const updateFacturePaymentMethod = async (id, mode_paiement) => {
  try {
    const validMethods = ["Chèque", "Espèces"];
    if (!validMethods.includes(mode_paiement)) {
      throw new Error("Mode de paiement invalide");
    }
    const [result] = await pool.query(
      `UPDATE factures SET mode_paiement = ? WHERE id = ?`,
      [mode_paiement, id]
    );
    if (result.affectedRows === 0) {
      throw new Error("Facture introuvable");
    }

    const [factureRows] = await pool.query(`SELECT * FROM factures WHERE id = ?`, [id]);
    if (factureRows.length === 0) {
      throw new Error("Facture introuvable après mise à jour");
    }
    const facture = factureRows[0];
    if (!facture.numero_facture || typeof facture.numero_facture !== 'string') {
      console.error('Invalid numero_facture in database for id:', id, facture.numero_facture);
      throw new Error("Numéro de facture invalide dans la base de données");
    }



  } catch (err) {
    console.error(`Error in updateFacturePaymentMethod for id ${id}:`, err.message); // Fixed template literal syntax
    throw err;
  }
};