import pool from "../config/db.js";

// Première fonction pour les réservations
export const getSessionbyIdAdehrent = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ 
        success: false,
        message: "ID adhérent requis"
      });
    }

    const adherentId = parseInt(id);
    if (isNaN(adherentId) || adherentId <= 0) {
      return res.status(400).json({ 
        success: false,
        message: "ID adhérent invalide"
      });
    }

    const query = `
      SELECT 
        r.*
      FROM reservation r
      INNER JOIN reservation_aderent ra ON r.id = ra.reservation_id
      WHERE ra.aderent_id = ?
      ORDER BY r.created_at DESC
    `;

    const [results] = await pool.query(query, [adherentId]);

    res.status(200).json({
      success: true,
      count: results.length,
      data: results
    });

  } catch (err) {
    console.error("Erreur dans getSessionbyIdAdehrent:", err);
    res.status(500).json({ 
      success: false,
      message: "Erreur serveur",
      error: err.message 
    });
  }
};

// Deuxième fonction pour le nombre total de séances
export const getSeanceTotale = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ 
        success: false,
        message: "ID adhérent requis"
      });
    }

    const adherentId = parseInt(id);
    if (isNaN(adherentId) || adherentId <= 0) {
      return res.status(400).json({ 
        success: false,
        message: "ID adhérent invalide"
      });
    }

    // Requête pour le nombre total de séances
    const query = `
      SELECT 
        COALESCE(SUM(pc.nombre_seances), 0) as total_seances,
        COUNT(a.id) as nombre_abonnements,
        -- Utilisation de JSON_ARRAYAGG et JSON_OBJECT pour sécuriser le JSON
        COALESCE(
          JSON_ARRAYAGG(
            JSON_OBJECT(
              'id', a.id,
              'nom_pack', COALESCE(pc.nom, 'N/A'),
              'nombre_seances', COALESCE(pc.nombre_seances, 0),
              'date_debut', DATE_FORMAT(a.date_debut, '%Y-%m-%d'),
              'date_fin', DATE_FORMAT(a.date_fin, '%Y-%m-%d'),
              'prix_ttc', COALESCE(a.prix_ttc, 0),
              'seances_consommees', (
                  SELECT COUNT(*)
                  FROM reservation r
                  INNER JOIN reservation_aderent ra ON r.id = ra.reservation_id
                  WHERE ra.aderent_id = a.adherent_id
                  AND STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') BETWEEN a.date_debut AND a.date_fin
              )
            )
          ),
          JSON_ARRAY()
        ) as details_abonnements
      FROM abnmts a
      LEFT JOIN pack_categorie pc ON a.pack_categorie_id = pc.id
      WHERE a.adherent_id = ?
    `;

    const [results] = await pool.query(query, [adherentId]);

    // Les détails sont déjà un objet/tableau JS grâce au driver mysql2 et les fonctions JSON
    let details = results[0].details_abonnements || [];
    // Si pour une raison quelconque c'est encore une string (dépend de la version de mysql/driver), on parse
    if (typeof details === 'string') {
       try {
        details = JSON.parse(details);
       } catch (e) {
        console.error("Erreur parsing final:", e);
        details = [];
       }
    }

    res.status(200).json({
      success: true,
      data: {
        adherent_id: adherentId,
        total_seances: parseInt(results[0].total_seances) || 0,
        nombre_abonnements: results[0].nombre_abonnements,
        details_abonnements: details
      }
    });

  } catch (err) {
    console.error("Erreur dans getSeanceTotale:", err);
    res.status(500).json({ 
      success: false,
      message: "Erreur serveur",
      error: err.message 
    });
  }
};