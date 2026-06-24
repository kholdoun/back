// controllers/coachController.js
import Coach from '../models/coachModel.js';
import pool from '../config/db.js'

// Créer un coach
export const createCoach = async (req, res) => {
  const { nom, prenom, email, phone, password, salary_type, hourly_rate, commission_rate, image } = req.body;

  try {
    // Vérifier si l'email existe déjà
    const existingCoach = await Coach.findByEmail(email);
    if (existingCoach) {
      return res.status(400).json({ message: 'Cet email est déjà utilisé' });
    }

    // Vérifier la longueur du mot de passe
    if (password.length < 6) {
      return res.status(400).json({ 
        message: 'Le mot de passe doit contenir au moins 6 caractères' 
      });
    }

    const newCoach = { 
      nom, 
      prenom, 
      email, 
      phone, 
      password, // Mot de passe non crypté
      salary_type, 
      hourly_rate, 
      salary_type, 
      hourly_rate, 
      commission_rate,
      image
    };

    const result = await Coach.create(newCoach);
    return res.status(201).json({ 
      message: 'Coach créé avec succès', 
      coachId: result.insertId 
    });
  } catch (err) {
    return res.status(500).json({ 
      message: 'Erreur lors de la création du coach', 
      error: err.message 
    });
  }
};

// Mettre à jour un coach
export const updateCoach = async (req, res) => {
  const { id } = req.params;
  const { nom, prenom, email, phone, password, salary_type, hourly_rate, commission_rate, image } = req.body;

  try {
    // Si un mot de passe est fourni, vérifier sa longueur
    if (password && password.length < 6) {
      return res.status(400).json({ 
        message: 'Le mot de passe doit contenir au moins 6 caractères' 
      });
    }

    const updatedCoach = { 
      nom, 
      prenom, 
      email, 
      phone, 
      password, // Mot de passe non crypté
      salary_type, 
      hourly_rate, 
      salary_type, 
      hourly_rate, 
      commission_rate,
      image
    };

    const result = await Coach.update(id, updatedCoach);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Coach non trouvé' });
    }
    return res.status(200).json({ message: 'Coach mis à jour avec succès' });
  } catch (err) {
    return res.status(500).json({ 
      message: 'Erreur lors de la mise à jour du coach', 
      error: err.message 
    });
  }
};

// Récupérer tous les coaches
export const getAllCoaches = async (req, res) => {
  try {
    const coaches = await Coach.getAllWithStats();
    
    // Retourner tous les champs, y compris le mot de passe
    return res.status(200).json(coaches);
  } catch (err) {
    return res.status(500).json({ 
      message: 'Erreur lors de la récupération des coaches', 
      error: err.message 
    });
  }
};

// Récupérer tous les noms et prénoms des coaches
export const getAllCoachNames = async (req, res) => {
  try {
    const names = await Coach.getAllNames();
    return res.status(200).json(names);
  } catch (err) {
    return res.status(500).json({ 
      message: 'Erreur lors de la récupération des noms des coaches', 
      error: err.message 
    });
  }
};

// Récupérer un coach par ID
export const getCoachById = async (req, res) => {
  const { id } = req.params;
  try {
    const coach = await Coach.getById(id);
    if (!coach) {
      return res.status(404).json({ message: 'Coach non trouvé' });
    }
    
    // Ne pas envoyer le mot de passe
    const { password, ...coachWithoutPassword } = coach;
    
    return res.status(200).json(coachWithoutPassword);
  } catch (err) {
    return res.status(500).json({ 
      message: 'Erreur lors de la récupération du coach', 
      error: err.message 
    });
  }
};

// Calculer le salaire mensuel d'un coach
export const getSalaireMensuel = async (req, res) => {
  const { id, annee, mois } = req.params;

  const cleanedMois = mois.trim().replace(/\n/g, ''); // Retirer les sauts de ligne
  const cleanedAnnee = annee.trim();

  try {
    const salaire = await Coach.calculerSalaireMensuel(id, cleanedAnnee, cleanedMois);
    res.status(200).json({ 
      coachId: id, 
      annee: cleanedAnnee, 
      mois: cleanedMois, 
      salaire 
    });
  } catch (err) {
    res.status(500).json({ 
      message: 'Erreur lors du calcul du salaire', 
      error: err.message 
    });
  }
};

// Récupérer les séances par mois avec salaire pour un coach
export const getSeancesByMonth = async (req, res) => {
  const { id, annee } = req.params;

  try {
    const seancesByMonth = await Coach.getSeancesByMonth(id, annee);
    res.status(200).json({ 
      coachId: id, 
      annee, 
      seancesByMonth 
    });
  } catch (err) {
    res.status(500).json({ 
      message: 'Erreur lors de la récupération des séances par mois', 
      error: err.message 
    });
  }
};

// Supprimer un coach
export const deleteCoach = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await Coach.delete(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Coach non trouvé' });
    }
    return res.status(200).json({ message: 'Coach supprimé avec succès' });
  } catch (err) {
    return res.status(500).json({ 
      message: 'Erreur lors de la suppression du coach', 
      error: err.message 
    });
  }
};

// Trouver un coach par email
export const findCoachByEmail = async (req, res) => {
  const { email } = req.body;
  try {
    if (!email) {
      return res.status(400).json({ message: 'Email requis' });
    }
    const coach = await Coach.findByEmail(email);
    if (!coach) {
      return res.status(404).json({ message: 'Coach non trouvé' });
    }
    const { password, ...coachWithoutPassword } = coach;
    return res.status(200).json(coachWithoutPassword);
  } catch (err) {
    return res.status(500).json({ 
      message: 'Erreur lors de la recherche du coach', 
      error: err.message 
    });
  }
};

// Payer un coach pour un adhérent spécifique
export const payerCoachParAdherent = async (req, res) => {
  const { coach_id, adherent_id, montant, methode_paiement, details } = req.body;

  // Validation des champs requis
  if (!coach_id || !adherent_id || !montant || !methode_paiement) {
    return res.status(400).json({ 
      message: 'Champs requis: coach_id, adherent_id, montant, methode_paiement' 
    });
  }

  // Validation du montant
  if (montant <= 0) {
    return res.status(400).json({ message: 'Le montant doit être supérieur à 0' });
  }

  try {
    // Vérifier si le coach existe
    const coach = await Coach.getById(coach_id);
    if (!coach) {
      return res.status(404).json({ message: 'Coach non trouvé' });
    }

    // Vérifier si l'adhérent existe
    const [adherent] = await pool.query(
      'SELECT id, nom, prenom FROM adherents WHERE id = ?',
      [adherent_id]
    );
    if (adherent.length === 0) {
      return res.status(404).json({ message: 'Adhérent non trouvé' });
    }

    // Insérer le paiement dans la table payment_coach
    const [result] = await pool.query(
      `INSERT INTO payment_coach 
       (coach_id, adherent_id, montant, date_paiement, type_paiement, methode_paiement, details, statut) 
       VALUES (?, ?, ?, NOW(), 'salaire', ?, ?, 'paye')`,
      [coach_id, adherent_id, montant, methode_paiement, details || `Paiement pour l'adhérent ${adherent[0].nom} ${adherent[0].prenom}`]
    );

    return res.status(201).json({
      message: 'Paiement enregistré avec succès',
      payment_id: result.insertId,
      payment: {
        id: result.insertId,
        coach_id,
        coach_nom: coach.nom,
        coach_prenom: coach.prenom,
        adherent_id,
        adherent_nom: adherent[0].nom,
        adherent_prenom: adherent[0].prenom,
        montant,
        methode_paiement,
        date_paiement: new Date(),
        details: details || `Paiement pour l'adhérent ${adherent[0].nom} ${adherent[0].prenom}`
      }
    });
  } catch (err) {
    console.error('Erreur lors du paiement du coach:', err);
    return res.status(500).json({
      message: 'Erreur lors de l\'enregistrement du paiement',
      error: err.message
    });
  }
};

// Récupérer les paiements d'un coach pour un adhérent spécifique
export const getPaiementsCoachParAdherent = async (req, res) => {
  const { coach_id, adherent_id } = req.params;

  try {
    // Récupérer tous les paiements effectués par cet adhérent pour ce coach
    const [paiements] = await pool.query(
      `SELECT 
        pc.id,
        pc.montant,
        pc.date_paiement,
        pc.methode_paiement,
        pc.details,
        pc.statut,
        a.nom as adherent_nom,
        a.prenom as adherent_prenom,
        c.nom as coach_nom,
        c.prenom as coach_prenom
      FROM payment_coach pc
      INNER JOIN adherents a ON pc.adherent_id = a.id
      INNER JOIN coaches c ON pc.coach_id = c.id
      WHERE pc.coach_id = ? AND pc.adherent_id = ?
      ORDER BY pc.date_paiement DESC`,
      [coach_id, adherent_id]
    );

    // Calculer le total payé
    const totalPaye = paiements.reduce((sum, p) => sum + parseFloat(p.montant), 0);

    res.status(200).json({
      paiements,
      total_paye: totalPaye
    });
  } catch (err) {
    console.error('Erreur lors de la récupération des paiements:', err);
    res.status(500).json({
      message: 'Erreur lors de la récupération des paiements',
      error: err.message
    });
  }
};