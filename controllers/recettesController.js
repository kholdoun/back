import pool from "../config/db.js";


// Fonction pour récupérer les groupes par école
export const getGroupesParEcole = async (req, res) => {
    try {
        const { ecole_id } = req.query;
        
        if (!ecole_id) {
            return res.status(400).json({ 
                success: false,
                error: 'L\'ID de l\'école est requis' 
            });
        }
        
        const [groupes] = await pool.execute(
            'SELECT id, nom FROM `groups` WHERE ecole_id = ? ORDER BY nom ASC',
            [ecole_id]
        );
        
        res.json({
            success: true,
            count: groupes.length,
            groupes
        });
        
    } catch (error) {
        console.error('Erreur lors de la récupération des groupes:', error);
        res.status(500).json({ 
            success: false,
            error: 'Erreur lors de la récupération des groupes',
            details: error.message 
        });
    }
};

// Fonction pour récupérer tous les groupes
export const getTousGroupes = async (req, res) => {
    try {
        const [groupes] = await pool.execute(
            `SELECT g.id, g.nom, e.nom as nom_ecole 
             FROM \`groups\` g 
             JOIN ecoles e ON g.ecole_id = e.id 
             ORDER BY e.nom, g.nom ASC`
        );
        
        res.json({
            success: true,
            count: groupes.length,
            groupes
        });
        
    } catch (error) {
        console.error('Erreur lors de la récupération des groupes:', error);
        res.status(500).json({ 
            success: false,
            error: 'Erreur lors de la récupération des groupes',
            details: error.message 
        });
    }
};

// Fonction pour récupérer toutes les écoles
export const getEcoles = async (req, res) => {
    try {
        const [ecoles] = await pool.execute(
            'SELECT id, nom FROM ecoles ORDER BY nom ASC'
        );
        
        res.json({
            success: true,
            count: ecoles.length,
            ecoles
        });
        
    } catch (error) {
        console.error('Erreur lors de la récupération des écoles:', error);
        res.status(500).json({ 
            success: false,
            error: 'Erreur lors de la récupération des écoles',
            details: error.message 
        });
    }
};

export const calculerRecettes = async (req, res) => {
    try {
        const { date_debut, date_fin, cours_id, groupe_id } = req.query;
        
        // Validation des dates
        if (!date_debut || !date_fin) {
            return res.status(400).json({ 
                success: false,
                error: 'Les dates de début et de fin sont requises' 
            });
        }

        // Convertir les dates
        const startDate = new Date(date_debut);
        const endDate = new Date(date_fin);
        
        if (startDate > endDate) {
            return res.status(400).json({ 
                success: false,
                error: 'La date de début doit être antérieure à la date de fin' 
            });
        }

        // Récupérer la liste des groupes pour l'école spécifiée
        let groupes = [];
        if (cours_id && cours_id !== 'tous') {
            const [groupesResult] = await pool.execute(
                `SELECT g.id, g.nom, g.description, g.ecole_id, g.created_at, g.updated_at
                 FROM \`groups\` g
                 WHERE g.ecole_id = ?
                 ORDER BY g.nom`,
                [cours_id]
            );
            groupes = groupesResult;
        }

        // Construction de la requête SQL pour les abonnements
        let query = `
WITH 
-- CTE pour les adhérents titulaires d'abonnements
titulaires_abonnements AS (
    SELECT 
        a.id as abonnement_id,
        a.adherent_id as adherent_id,
        a.cours_id,
        a.groupe_id,
        a.date_debut as abonnement_debut,
        a.date_fin as abonnement_fin,
        a.prix_ttc,
        a.remise,
        a.durer_mois,
        e.nom as nom_ecole,
        g.nom as nom_groupe,
        a.prix_ttc * (1 - COALESCE(a.remise, 0) / 100) as prix_apres_remise,
        adh.nom as adherent_nom,
        adh.prenom as adherent_prenom,
        CONCAT(adh.prenom, ' ', adh.nom) as adherent_full_name,
        COALESCE(pc.nombre_de_personne, a.nombre_de_personne, 1) as nombre_personnes,
        pc.nom as nom_pack,
        pc.nombre_activiter,
        pc.nombre_seances,
        'titulaire' as type_adherent,
        NULL as parrain_id,
        NULL as parrain_nom,
        NULL as parrain_prenom,
        NULL as parrain_ecole_nom,
        NULL as parrain_groupe_nom
    FROM abnmts a
    JOIN ecoles e ON a.cours_id = e.id
    LEFT JOIN \`groups\` g ON a.groupe_id = g.id
    LEFT JOIN adherents adh ON a.adherent_id = adh.id
    LEFT JOIN pack_categorie pc ON a.pack_categorie_id = pc.id
    WHERE a.date_debut <= ? 
        AND a.date_fin >= ?
),
-- CTE pour les adhérents qui partagent les abonnements via pack
adherents_partage AS (
    SELECT 
        a.id as abonnement_id,
        p.adherent_id as adherent_id,
        a.cours_id,
        p.group_id as groupe_id,
        a.date_debut as abonnement_debut,
        a.date_fin as abonnement_fin,
        a.prix_ttc,
        a.remise,
        a.durer_mois,
        e_filleul.nom as nom_ecole,
        g.nom as nom_groupe,
        a.prix_ttc * (1 - COALESCE(a.remise, 0) / 100) as prix_apres_remise,
        adh.nom as adherent_nom,
        adh.prenom as adherent_prenom,
        CONCAT(adh.prenom, ' ', adh.nom) as adherent_full_name,
        COALESCE(pc.nombre_de_personne, a.nombre_de_personne, 1) as nombre_personnes,
        pc.nom as nom_pack,
        pc.nombre_activiter,
        pc.nombre_seances,
        'partage' as type_adherent,
        a.adherent_id as parrain_id,
        parrain.nom as parrain_nom,
        parrain.prenom as parrain_prenom,
        -- École et groupe du parrain
        e_parrain.nom as parrain_ecole_nom,
        g_parrain.nom as parrain_groupe_nom
    FROM abnmts a
    JOIN pack p ON a.id = p.abnmts_id
    -- Jointure pour le groupe du filleul et son école
    LEFT JOIN \`groups\` g ON p.group_id = g.id
    LEFT JOIN ecoles e_filleul ON g.ecole_id = e_filleul.id
    JOIN adherents adh ON p.adherent_id = adh.id
    LEFT JOIN pack_categorie pc ON a.pack_categorie_id = pc.id
    -- Informations du parrain (titulaire de l'abonnement)
    LEFT JOIN adherents parrain ON a.adherent_id = parrain.id
    -- École du parrain (via le cours_id de l'abonnement)
    LEFT JOIN ecoles e_parrain ON a.cours_id = e_parrain.id
    -- Groupe du parrain (via le groupe_id de l'abonnement)
    LEFT JOIN \`groups\` g_parrain ON a.groupe_id = g_parrain.id
    WHERE a.date_debut <= ? 
        AND a.date_fin >= ?
        AND p.adherent_id != a.adherent_id  -- Exclure le titulaire lui-même
)
-- Combiner les deux CTE
SELECT * FROM titulaires_abonnements
UNION ALL
SELECT * FROM adherents_partage
`;

        const params = [date_fin, date_debut, date_fin, date_debut];

        // Variables pour la construction dynamique de la requête
        let whereClauseTitulaire = '';
        let whereClausePartage = '';
        let hasCoursFilter = false;
        let hasGroupeFilter = false;

        // Filtrer par cours_id si spécifié
        if (cours_id && cours_id !== 'tous') {
            whereClauseTitulaire += ' AND a.cours_id = ?';
            whereClausePartage += ' AND e_filleul.id = ?';
            hasCoursFilter = true;
        }

        // Filtrer par groupe_id si spécifié
        if (groupe_id && groupe_id !== 'tous') {
            whereClauseTitulaire += ' AND a.groupe_id = ?';
            whereClausePartage += ' AND p.group_id = ?';
            hasGroupeFilter = true;
        }

        // Si des filtres sont spécifiés, reconstruire la requête avec les clauses WHERE
        if (hasCoursFilter || hasGroupeFilter) {
            query = `
WITH 
-- CTE pour les adhérents titulaires d'abonnements
titulaires_abonnements AS (
    SELECT 
        a.id as abonnement_id,
        a.adherent_id as adherent_id,
        a.cours_id,
        a.groupe_id,
        a.date_debut as abonnement_debut,
        a.date_fin as abonnement_fin,
        a.prix_ttc,
        a.remise,
        a.durer_mois,
        e.nom as nom_ecole,
        g.nom as nom_groupe,
        a.prix_ttc * (1 - COALESCE(a.remise, 0) / 100) as prix_apres_remise,
        adh.nom as adherent_nom,
        adh.prenom as adherent_prenom,
        CONCAT(adh.prenom, ' ', adh.nom) as adherent_full_name,
        COALESCE(pc.nombre_de_personne, a.nombre_de_personne, 1) as nombre_personnes,
        pc.nom as nom_pack,
        pc.nombre_activiter,
        pc.nombre_seances,
        'titulaire' as type_adherent,
        NULL as parrain_id,
        NULL as parrain_nom,
        NULL as parrain_prenom,
        NULL as parrain_ecole_nom,
        NULL as parrain_groupe_nom
    FROM abnmts a
    JOIN ecoles e ON a.cours_id = e.id
    LEFT JOIN \`groups\` g ON a.groupe_id = g.id
    LEFT JOIN adherents adh ON a.adherent_id = adh.id
    LEFT JOIN pack_categorie pc ON a.pack_categorie_id = pc.id
    WHERE a.date_debut <= ? 
        AND a.date_fin >= ?
        ${whereClauseTitulaire}
),
-- CTE pour les adhérents qui partagent les abonnements via pack
adherents_partage AS (
    SELECT 
        a.id as abonnement_id,
        p.adherent_id as adherent_id,
        a.cours_id,
        p.group_id as groupe_id,
        a.date_debut as abonnement_debut,
        a.date_fin as abonnement_fin,
        a.prix_ttc,
        a.remise,
        a.durer_mois,
        e_filleul.nom as nom_ecole,
        g.nom as nom_groupe,
        a.prix_ttc * (1 - COALESCE(a.remise, 0) / 100) as prix_apres_remise,
        adh.nom as adherent_nom,
        adh.prenom as adherent_prenom,
        CONCAT(adh.prenom, ' ', adh.nom) as adherent_full_name,
        COALESCE(pc.nombre_de_personne, a.nombre_de_personne, 1) as nombre_personnes,
        pc.nom as nom_pack,
        pc.nombre_activiter,
        pc.nombre_seances,
        'partage' as type_adherent,
        a.adherent_id as parrain_id,
        parrain.nom as parrain_nom,
        parrain.prenom as parrain_prenom,
        -- École et groupe du parrain
        e_parrain.nom as parrain_ecole_nom,
        g_parrain.nom as parrain_groupe_nom
    FROM abnmts a
    JOIN pack p ON a.id = p.abnmts_id
    -- Jointure pour le groupe du filleul et son école
    LEFT JOIN \`groups\` g ON p.group_id = g.id
    LEFT JOIN ecoles e_filleul ON g.ecole_id = e_filleul.id
    JOIN adherents adh ON p.adherent_id = adh.id
    LEFT JOIN pack_categorie pc ON a.pack_categorie_id = pc.id
    -- Informations du parrain (titulaire de l'abonnement)
    LEFT JOIN adherents parrain ON a.adherent_id = parrain.id
    -- École du parrain (via le cours_id de l'abonnement)
    LEFT JOIN ecoles e_parrain ON a.cours_id = e_parrain.id
    -- Groupe du parrain (via le groupe_id de l'abonnement)
    LEFT JOIN \`groups\` g_parrain ON a.groupe_id = g_parrain.id
    WHERE a.date_debut <= ? 
        AND a.date_fin >= ?
        AND p.adherent_id != a.adherent_id
        ${whereClausePartage}
)
-- Combiner les deux CTE
SELECT * FROM titulaires_abonnements
UNION ALL
SELECT * FROM adherents_partage
`;

            // Reconstruction des paramètres
            params.length = 0;
            
            // Paramètres pour titulaires_abonnements
            params.push(date_fin, date_debut);
            if (hasCoursFilter) params.push(cours_id);
            if (hasGroupeFilter) params.push(groupe_id);
            
            // Paramètres pour adherents_partage
            params.push(date_fin, date_debut);
            if (hasCoursFilter) params.push(cours_id);
            if (hasGroupeFilter) params.push(groupe_id);
        }

        // Ajouter le tri
        query += ` ORDER BY nom_ecole, nom_groupe, type_adherent, adherent_nom, adherent_prenom, abonnement_debut`;

        // Exécuter la requête
        const [abonnements] = await pool.execute(query, params);
        
        // Calculer les recettes avec la durée réelle de l'abonnement (en jours)
        const resultats = abonnements.map(abonnement => {
            const prixTtc = parseFloat(abonnement.prix_ttc) || 0;
            const remise = parseFloat(abonnement.remise) || 0;
            const nombrePersonnes = parseInt(abonnement.nombre_personnes) || 1;
            
            // Calcul de la durée RÉELLE de l'abonnement en jours
            const debutAb = new Date(abonnement.abonnement_debut);
            const finAb = new Date(abonnement.abonnement_fin);
            const dureeJoursAbonnement = Math.ceil((finAb - debutAb) / (1000 * 60 * 60 * 24)) + 1;
            
            const prixApresRemise = prixTtc * (1 - remise / 100);
            const prixApresRemiseParPersonne = prixApresRemise / nombrePersonnes;
            const prixJournalierParPersonne = prixApresRemiseParPersonne / dureeJoursAbonnement;
            const prixJournalierTotal = prixJournalierParPersonne;
            
            const debutPer = new Date(date_debut);
            const finPer = new Date(date_fin);
            
            if (finAb < debutPer || debutAb > finPer) {
                return {
                    ...abonnement,
                    prix_apres_remise_par_personne: parseFloat(prixApresRemiseParPersonne.toFixed(2)),
                    duree_jours: dureeJoursAbonnement,
                    prix_journalier_par_personne: parseFloat(prixJournalierParPersonne.toFixed(2)),
                    prix_journalier_total: parseFloat(prixJournalierTotal.toFixed(2)),
                    jours_chevauchement: 0,
                    recette_periode: 0,
                    recette_attribuee: 0,
                    part_abonnement: parseFloat((prixTtc / nombrePersonnes).toFixed(2))
                };
            }
            
            const debutChev = debutAb > debutPer ? debutAb : debutPer;
            const finChev = finAb < finPer ? finAb : finPer;
            const joursChevauchement = Math.ceil((finChev - debutChev) / (1000 * 60 * 60 * 24)) + 1;
            const recette = prixJournalierTotal * joursChevauchement;
            const recetteAttribuee = recette;
            
            // Créer l'objet sans inclure durer_mois
            const { durer_mois, ...abonnementSansMois } = abonnement;
            
            return {
                ...abonnementSansMois,
                prix_apres_remise_par_personne: parseFloat(prixApresRemiseParPersonne.toFixed(2)),
                duree_jours: dureeJoursAbonnement,
                prix_journalier_par_personne: parseFloat(prixJournalierParPersonne.toFixed(2)),
                prix_journalier_total: parseFloat(prixJournalierTotal.toFixed(2)),
                jours_chevauchement: joursChevauchement,
                recette_periode: parseFloat(recette.toFixed(2)),
                recette_attribuee: parseFloat(recetteAttribuee.toFixed(2)),
                part_abonnement: parseFloat((prixTtc / nombrePersonnes).toFixed(2))
            };
        });

        // Calcul des totaux (le reste du code reste identique)
        const totalRecette = resultats.reduce((sum, item) => sum + item.recette_periode, 0);
        const totalRecetteAttribuee = resultats.reduce((sum, item) => sum + item.recette_attribuee, 0);
        const nombreAdherents = resultats.length;
        const nombreTitulaires = resultats.filter(item => item.type_adherent === 'titulaire').length;
        const nombrePartage = resultats.filter(item => item.type_adherent === 'partage').length;
        const totalPersonnes = resultats.reduce((sum, item) => sum + item.nombre_personnes, 0);
        
        // Calcul par école
        const recettesParEcole = {};
        const recettesParGroupe = {};
        const recettesParPack = {};
        const recettesParType = {};
        const recettesParParrain = {};
        
        resultats.forEach(item => {
            const ecoleNom = item.nom_ecole;
            const groupeNom = item.nom_groupe || 'Sans groupe';
            const packNom = item.nom_pack || 'Sans pack';
            const typeAdherent = item.type_adherent;
            const parrainKey = item.parrain_id ? `${item.parrain_nom} ${item.parrain_prenom}` : 'Sans parrain';
            
            const recetteAttribuee = parseFloat(item.recette_attribuee) || 0;
            const nombrePersonnes = parseInt(item.nombre_personnes) || 1;
            
            // Par école
            if (!recettesParEcole[ecoleNom]) {
                recettesParEcole[ecoleNom] = {
                    total: 0,
                    count: 0,
                    personnes: 0,
                    titulaires: 0,
                    partage: 0
                };
            }
            recettesParEcole[ecoleNom].total += recetteAttribuee;
            recettesParEcole[ecoleNom].count += 1;
            recettesParEcole[ecoleNom].personnes += nombrePersonnes;
            recettesParEcole[ecoleNom][typeAdherent + 's'] += 1;
            
            // Par groupe
            const keyGroupe = `${ecoleNom} - ${groupeNom}`;
            if (!recettesParGroupe[keyGroupe]) {
                recettesParGroupe[keyGroupe] = {
                    ecole: ecoleNom,
                    groupe: groupeNom,
                    total: 0,
                    count: 0,
                    personnes: 0,
                    titulaires: 0,
                    partage: 0
                };
            }
            recettesParGroupe[keyGroupe].total += recetteAttribuee;
            recettesParGroupe[keyGroupe].count += 1;
            recettesParGroupe[keyGroupe].personnes += nombrePersonnes;
            recettesParGroupe[keyGroupe][typeAdherent + 's'] += 1;
            
            // Par pack
            if (!recettesParPack[packNom]) {
                recettesParPack[packNom] = {
                    nom: packNom,
                    total: 0,
                    count: 0,
                    personnes: 0,
                    titulaires: 0,
                    partage: 0,
                    prix_moyen: 0
                };
            }
            recettesParPack[packNom].total += recetteAttribuee;
            recettesParPack[packNom].count += 1;
            recettesParPack[packNom].personnes += nombrePersonnes;
            recettesParPack[packNom][typeAdherent + 's'] += 1;
            
            // Par type d'adhérent
            if (!recettesParType[typeAdherent]) {
                recettesParType[typeAdherent] = {
                    type: typeAdherent,
                    total: 0,
                    count: 0,
                    personnes: 0
                };
            }
            recettesParType[typeAdherent].total += recetteAttribuee;
            recettesParType[typeAdherent].count += 1;
            recettesParType[typeAdherent].personnes += nombrePersonnes;
            
            // Par parrain
            if (item.parrain_id) {
                if (!recettesParParrain[parrainKey]) {
                    recettesParParrain[parrainKey] = {
                        parrain_id: item.parrain_id,
                        parrain_nom: item.parrain_nom,
                        parrain_prenom: item.parrain_prenom,
                        parrain_ecole: item.parrain_ecole_nom || 'Non spécifiée',
                        parrain_groupe: item.parrain_groupe_nom || 'Non spécifié',
                        total: 0,
                        count: 0,
                        personnes: 0
                    };
                }
                recettesParParrain[parrainKey].total += recetteAttribuee;
                recettesParParrain[parrainKey].count += 1;
                recettesParParrain[parrainKey].personnes += nombrePersonnes;
            }
        });

        // Calculer le prix moyen par pack
        Object.keys(recettesParPack).forEach(packNom => {
            const pack = recettesParPack[packNom];
            pack.prix_moyen = pack.count > 0 ? parseFloat((pack.total / pack.count).toFixed(2)) : 0;
        });

        // Construire la liste des groupes avec leurs informations et statistiques
        const groupesAvecStats = groupes.map(groupe => {
            const abonnementsGroupe = resultats.filter(item => 
                item.groupe_id === groupe.id
            );
            
            const totalRecetteGroupe = abonnementsGroupe.reduce((sum, item) => sum + item.recette_periode, 0);
            const nombreAdherentsGroupe = abonnementsGroupe.length;
            const nombrePersonnesGroupe = abonnementsGroupe.reduce((sum, item) => sum + item.nombre_personnes, 0);
            const titulairesGroupe = abonnementsGroupe.filter(item => item.type_adherent === 'titulaire').length;
            const partageGroupe = abonnementsGroupe.filter(item => item.type_adherent === 'partage').length;
            
            return {
                id: groupe.id,
                nom: groupe.nom,
                description: groupe.description,
                ecole_id: groupe.ecole_id,
                statistiques: {
                    nombre_adherents: nombreAdherentsGroupe,
                    nombre_personnes: nombrePersonnesGroupe,
                    nombre_titulaires: titulairesGroupe,
                    nombre_partage: partageGroupe,
                    total_recette: parseFloat(totalRecetteGroupe.toFixed(2)),
                    recette_moyenne_par_adherent: nombreAdherentsGroupe > 0 
                        ? parseFloat((totalRecetteGroupe / nombreAdherentsGroupe).toFixed(2))
                        : 0,
                    recette_moyenne_par_personne: nombrePersonnesGroupe > 0 
                        ? parseFloat((totalRecetteGroupe / nombrePersonnesGroupe).toFixed(2))
                        : 0
                },
                abonnements: abonnementsGroupe.map(item => ({
                    adherent_id: item.adherent_id,
                    adherent_nom: item.adherent_nom,
                    adherent_prenom: item.adherent_prenom,
                    type_adherent: item.type_adherent,
                    recette: item.recette_periode,
                    prix_ttc: item.prix_ttc,
                    nom_pack: item.nom_pack,
                    abonnement_debut: item.abonnement_debut,
                    abonnement_fin: item.abonnement_fin
                }))
            };
        });

        res.json({
            success: true,
            periode: {
                date_debut,
                date_fin
            },
            filtres: {
                cours_id: cours_id || 'tous',
                groupe_id: groupe_id || 'tous'
            },
            groupes: groupesAvecStats,
            recettes: resultats,
            resume: {
                nombre_total_adherents: nombreAdherents,
                nombre_titulaires: nombreTitulaires,
                nombre_partage: nombrePartage,
                total_personnes: totalPersonnes,
                total_recette: parseFloat(totalRecette.toFixed(2)),
                total_recette_attribuee: parseFloat(totalRecetteAttribuee.toFixed(2)),
                recette_moyenne: nombreAdherents > 0 
                    ? parseFloat((totalRecetteAttribuee / nombreAdherents).toFixed(2))
                    : 0,
                recette_par_personne: totalPersonnes > 0 
                    ? parseFloat((totalRecetteAttribuee / totalPersonnes).toFixed(2))
                    : 0,
                recettes_par_type: recettesParType,
                recettes_par_ecole: recettesParEcole,
                recettes_par_groupe: recettesParGroupe,
                recettes_par_pack: recettesParPack,
                recettes_par_parrain: recettesParParrain
            }
        });

    } catch (error) {
        console.error('Erreur lors du calcul des recettes:', error);
        res.status(500).json({ 
            success: false,
            error: 'Erreur lors du calcul des recettes',
            details: error.message 
        });
    }
};