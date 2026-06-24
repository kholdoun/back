// controllers/presenceCoachController.js
import pool from "../config/db.js";

// controllers/presenceCoachController.js
export const print = async (req, res) => {
  try {
    const query = `
      SELECT 
        c.id as coach_id,
        c.nom,
        c.prenom,
        c.commission_rate,
        c.hourly_rate,
        rc.present,
        r.jour,
        r.creneau,
        g.nom as groupe_nom,
        e.nom as ecole_nom,
        rc.created_at,
        (SELECT COUNT(*) FROM reservation_aderent ra WHERE ra.reservation_id = r.id) as nombre_adherents,
        (SELECT COUNT(*) FROM reservation_aderent ra WHERE ra.reservation_id = r.id AND ra.present = 1) as nombre_adherents_presents,
        (
          SELECT COALESCE(SUM(
            COALESCE(
              (
                SELECT TRUNCATE(a2.prix_ttc / (GREATEST(a2.durer_mois, 1) * 30), 3)
                FROM pack p2
                JOIN abnmts a2 ON p2.abnmts_id = a2.id
                WHERE p2.adherent_id = ra.aderent_id
                  AND STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') BETWEEN a2.date_debut AND a2.date_fin
                  AND p2.ecole_id = e.id
                LIMIT 1
              ),
              (
                SELECT TRUNCATE(a1.prix_ttc / (GREATEST(a1.durer_mois, 1) * 30), 3)
                FROM abnmts a1
                JOIN \`groups\` g1 ON a1.groupe_id = g1.id
                WHERE a1.adherent_id = ra.aderent_id
                  AND STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') BETWEEN a1.date_debut AND a1.date_fin
                  AND g1.ecole_id = e.id
                LIMIT 1
              ),
             0
            ) 
          ), 0)
          FROM reservation_aderent ra
          WHERE ra.reservation_id = r.id AND ra.present = 1
        ) as total_prix_seance
      FROM reservation_coach rc
      INNER JOIN coaches c ON rc.coach_id = c.id
      INNER JOIN reservation r ON rc.reservation_id = r.id
      INNER JOIN \`groups\` g ON rc.group_id = g.id
      INNER JOIN ecoles e ON g.ecole_id = e.id
      ORDER BY r.jour, c.nom, c.prenom
    `;

    const [results] = await pool.execute(query);

    // Récupérer le total des paiements par coach
    let paymentQuery = `
      SELECT coach_id, montant, date_paiement, type_paiement 
      FROM payment_coach 
      WHERE statut = 'paye'
    `;

    const [paymentResults] = await pool.execute(paymentQuery);

    // Transformer les données en format plus adapté pour l'affichage
    const presenceData = transformPresenceData(results);

    res.json({
      success: true,
      data: presenceData,
      rawData: results,
      payments: paymentResults
    });

  } catch (err) {
    console.error("Erreur lors de la récupération des présences:", err);
    res.status(500).json({
      success: false,
      message: "Erreur serveur"
    });
  }
};

export const getCoachPresenceSummary = async (req, res) => {
  try {
    const { startDate, endDate, month, year } = req.body;

    let query = `
      SELECT 
        c.id as coach_id,
        CONCAT(c.nom, ' ', c.prenom) as coach_name,
        COUNT(rc.present) as total_seances,
        SUM(CASE WHEN rc.present = 1 THEN 1 ELSE 0 END) as seances_present,
        SUM(CASE WHEN rc.present = 0 THEN 1 ELSE 0 END) as seances_abscent,
        DATE(r.jour) as date_seance
      FROM reservation_coach rc
      INNER JOIN coaches c ON rc.coach_id = c.id
      INNER JOIN reservation r ON rc.reservation_id = r.id
      WHERE 1=1
    `;

    const params = [];

    if (startDate && endDate) {
      query += ` AND DATE(r.jour) BETWEEN ? AND ?`;
      params.push(startDate, endDate);
    }

    if (month && year) {
      query += ` AND MONTH(r.jour) = ? AND YEAR(r.jour) = ?`;
      params.push(month, year);
    }

    query += ` GROUP BY c.id, DATE(r.jour) ORDER BY c.nom, c.prenom, DATE(r.jour)`;

    const [results] = await pool.execute(query, params);

    res.json({
      success: true,
      data: results
    });

  } catch (err) {
    console.error("Erreur lors de la récupération du résumé:", err);
    res.status(500).json({
      success: false,
      message: "Erreur serveur"
    });
  }
};

export const getCoachPresence = async (req, res) => {
  try {
    const { coachId } = req.params;
    
    // Vérifier que le coach existe et récupérer ses infos
    const [coachInfo] = await pool.query(`
      SELECT 
        c.id, 
        c.nom, 
        c.prenom, 
        c.hourly_rate, 
        c.salary_type,
        e.id as ecole_id,
        e.nom as ecole_nom
      FROM coaches c
      LEFT JOIN ecole_coach ec ON c.id = ec.coach_id
      LEFT JOIN ecoles e ON ec.ecole_id = e.id
      WHERE c.id = ?
    `, [coachId]);
    
    if (coachInfo.length === 0) {
      return res.status(404).json({ message: 'Coach non trouvé' });
    }
    
    const coach = coachInfo[0];
    const hourlyRate = parseFloat(coach.hourly_rate) || 0;
    
    const { startDate, endDate, month, year } = req.query;

    // Récupérer les réservations - Utiliser ecole_id directement de la table groups
    let reservationsQuery = `
      SELECT 
        rc.reservation_id,
        rc.present,
        rc.created_at as date_affectation,
        r.id as reservation_id_details,
        r.jour,
        r.creneau,
        r.terrain,
        r.client,
        r.telephone,
        r.statut,
        r.created_at as reservation_date,
        r.prixTotal,
        r.avance,
        e.id as emplacement_id,
        e.nom as emplacement_nom,
        e.nombre_terrains,
        g.id as groupe_id,
        g.nom as groupe_nom,
        g.ecole_id as groupe_ecole_id,
        ecole.id as ecole_id,
        ecole.nom as ecole_nom,
        CASE 
          WHEN r.creneau LIKE '%-%' THEN
            TIMESTAMPDIFF(MINUTE, 
              STR_TO_DATE(SUBSTRING_INDEX(r.creneau, '-', 1), '%Hh%i'), 
              STR_TO_DATE(SUBSTRING_INDEX(r.creneau, '-', -1), '%Hh%i')
            )
          ELSE 60
        END as duree_minutes,
        c.id as cours_id,
        c.nom as cours_nom
      FROM reservation_coach rc
      INNER JOIN reservation r ON rc.reservation_id = r.id
      INNER JOIN emplacements e ON r.idEmplacement = e.id
      LEFT JOIN \`groups\` g ON rc.group_id = g.id
      LEFT JOIN ecoles ecole ON g.ecole_id = ecole.id
      LEFT JOIN cours c ON rc.cour_id = c.id
      WHERE rc.coach_id = ?
    `;

    const reservationsParams = [coachId];

    if (startDate && endDate) {
      reservationsQuery += ` AND STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') BETWEEN ? AND ?`;
      reservationsParams.push(startDate, endDate);
    }
    if (month) {
      reservationsQuery += ` AND MONTH(STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y')) = ?`;
      reservationsParams.push(month);
    }
    if (year) {
      reservationsQuery += ` AND YEAR(STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y')) = ?`;
      reservationsParams.push(year);
    }

    reservationsQuery += ` ORDER BY STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') DESC, r.creneau`;

    const [reservations] = await pool.query(reservationsQuery, reservationsParams);
    
    // Calculer pour chaque réservation le montant dû
    const reservationsWithAmount = reservations.map(reservation => {
      const dureeHeures = reservation.duree_minutes / 60;
      const montantDu = hourlyRate * dureeHeures;
      
      return {
        ...reservation,
        duree_heures: parseFloat(dureeHeures.toFixed(2)),
        montant_du: parseFloat(montantDu.toFixed(2)),
        date_reservation_parsee: reservation.jour ? new Date(reservation.jour.split(' ').pop().split('/').reverse().join('-')) : null
      };
    });
    
    // Filtrer seulement les réservations où le coach est présent (present = 1)
    const reservationsPresent = reservationsWithAmount.filter(r => r.present === 1);
    
    // Supprimer les doublons basés sur reservation_id + ecole_id
    const reservationsSansDoublons = [];
    const seenKeys = new Set();
    
    for (const reservation of reservationsPresent) {
      const key = `${reservation.reservation_id_details}-${reservation.ecole_id || 'none'}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        reservationsSansDoublons.push(reservation);
      }
    }
    
    // Calculer les totaux
    let totalHeuresPresent = 0;
    let totalMontantDu = 0;
    
    reservationsSansDoublons.forEach(reservation => {
      totalHeuresPresent += reservation.duree_heures;
      totalMontantDu += reservation.montant_du;
    });
    
    // Récupérer les paiements déjà effectués pour ce coach
    let paymentQuery = `
      SELECT 
        COALESCE(SUM(montant), 0) as total_paye
      FROM payment_coach
      WHERE coach_id = ? AND statut = 'paye'
    `;
    const paymentParams = [coachId];

    if (startDate && endDate) {
      paymentQuery += ` AND DATE(date_paiement) BETWEEN ? AND ?`;
      paymentParams.push(startDate, endDate);
    }
    if (month) {
      paymentQuery += ` AND MONTH(date_paiement) = ?`;
      paymentParams.push(month);
    }
    if (year) {
      paymentQuery += ` AND YEAR(date_paiement) = ?`;
      paymentParams.push(year);
    }

    const [paiementsEffectues] = await pool.query(paymentQuery, paymentParams);
    
    const totalPaye = parseFloat(paiementsEffectues[0]?.total_paye || 0);
    const resteAPayer = totalMontantDu - totalPaye;
    
    // Grouper les réservations par mois
    const reservationsByMonth = reservationsSansDoublons.reduce((acc, reservation) => {
      if (reservation.date_reservation_parsee) {
        const monthYear = reservation.date_reservation_parsee.toLocaleString('fr-FR', { month: 'long', year: 'numeric' });
        if (!acc[monthYear]) {
          acc[monthYear] = [];
        }
        acc[monthYear].push(reservation);
      }
      return acc;
    }, {});
    
    // Grouper les réservations par école - UNIQUEMENT si le groupe appartient à cette école
    const reservationsByEcole = reservationsSansDoublons.reduce((acc, reservation) => {
      const ecoleId = reservation.ecole_id || 'unknown';
      const ecoleNom = reservation.ecole_nom || 'Non assigné';
      
      // Vérifier que la réservation appartient bien à cette école
      // Le groupe doit avoir ecole_id qui correspond à ecole_id
      if (reservation.groupe_id && reservation.groupe_ecole_id) {
        if (reservation.groupe_ecole_id !== ecoleId) {
          // Cette réservation n'appartient pas à cette école, skip
          return acc;
        }
      }
      
      if (!acc[ecoleId]) {
        acc[ecoleId] = {
          ecole_id: ecoleId,
          ecole_nom: ecoleNom,
          total_heures: 0,
          total_montant: 0,
          nombre_seances: 0,
          reservations: []
        };
      }
      
      acc[ecoleId].total_heures += reservation.duree_heures;
      acc[ecoleId].total_montant += reservation.montant_du;
      acc[ecoleId].nombre_seances += 1;
      acc[ecoleId].reservations.push(reservation);
      
      return acc;
    }, {});
    
    // Calculer les totaux par école
    const ecolesStats = Object.values(reservationsByEcole).map(ecole => ({
      ...ecole,
      total_heures: parseFloat(ecole.total_heures.toFixed(2)),
      total_montant: parseFloat(ecole.total_montant.toFixed(2)),
      pourcentage_total: totalMontantDu > 0 ? parseFloat(((ecole.total_montant / totalMontantDu) * 100).toFixed(1)) : 0
    }));
    
    // Structure de la réponse
    const responseData = {
      coach_info: {
        id: coach.id,
        nom: coach.nom,
        prenom: coach.prenom,
        hourly_rate: hourlyRate,
        salary_type: coach.salary_type,
        unite: 'dt/heure',
        ecole: coach.ecole_nom ? {
          id: coach.ecole_id,
          nom: coach.ecole_nom
        } : null
      },
      statistiques: {
        total_reservations_present: reservationsSansDoublons.length,
        total_reservations_total: reservations.filter(r => r.present === 1).length,
        total_heures_present: parseFloat(totalHeuresPresent.toFixed(2)),
        montant_total_a_payer: parseFloat(totalMontantDu.toFixed(2)),
        montant_total_deja_paye: totalPaye,
        montant_reste_a_payer: parseFloat(resteAPayer.toFixed(2)),
        taux_horaire: hourlyRate
      },
      ecoles: ecolesStats,
      reservations: reservationsSansDoublons.map(r => ({
        id: r.reservation_id_details,
        jour: r.jour,
        creneau: r.creneau,
        terrain: r.terrain,
        client: r.client,
        telephone: r.telephone,
        statut: r.statut,
        emplacement: {
          id: r.emplacement_id,
          nom: r.emplacement_nom
        },
        ecole: r.ecole_nom ? {
          id: r.ecole_id,
          nom: r.ecole_nom
        } : null,
        groupe: r.groupe_nom ? {
          id: r.groupe_id,
          nom: r.groupe_nom
        } : null,
        cours: r.cours_nom ? {
          id: r.cours_id,
          nom: r.cours_nom
        } : null,
        duree_minutes: r.duree_minutes,
        duree_heures: r.duree_heures,
        montant_du: r.montant_du,
        prix_reservation: r.prixTotal,
        avance_reservation: r.avance
      })),
      reservations_par_mois: reservationsByMonth
    };
    
    res.json(responseData);
    
  } catch (err) {
    console.error('Erreur getCoachPresence:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// Fonction utilitaire pour transformer les données
const transformPresenceData = (rawData) => {
  const coachesMap = new Map();
  const datesSet = new Set();

  rawData.forEach(row => {
    const dateKey = row.jour;
    datesSet.add(dateKey);
    
    if (!coachesMap.has(row.coach_id)) {
      coachesMap.set(row.coach_id, {
        id: row.coach_id,
        nom: row.nom,
        prenom: row.prenom,
        commissionRate: row.commission_rate,
        hourlyRate: row.hourly_rate,
        presences: new Map()
      });
    }
    
    const coach = coachesMap.get(row.coach_id);
    coach.presences.set(dateKey, row.present);
  });

  return {
    coaches: Array.from(coachesMap.values()),
    dates: Array.from(datesSet).sort()
  };
};