import pool from "../config/db.js";
import bcrypt from "bcryptjs";

class Adherent {
    static async create(
        nom,
        prenom,
        email,
        cours_id,
        groupe_id,
        password,
        role,
        phone,
        phone2 = null,
        assurance = null,
        date_validite_assurance = null,
        image = null,
        date_naissance = null,
        // Nouveaux paramètres
        type_paiement_assurance = null,
        banque = null,
        numero_compte = null,
        details_paiement = null,
        favorie = 0,
        permission_reservation = 0
    ) {
        const finalEmail = email && email.trim() !== '' ? email : null;

        const [result] = await pool.query(
            `INSERT INTO adherents 
            (nom, prenom, email, ecole_id, groupe_id, password, role, phone, phone2, 
             assurance, date_validite_assurance, image, date_naissance,
             type_paiement_assurance, banque, numero_compte, details_paiement, favorie, permission_reservation) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                nom, prenom, finalEmail, cours_id, groupe_id, password, role, phone, phone2,
                assurance, date_validite_assurance, image, date_naissance,
                type_paiement_assurance, banque, numero_compte, details_paiement, favorie, permission_reservation
            ]
        );
        return result.insertId;
    }
    // Ajoutez cette méthode à la classe Adherent dans adherentModel.js
    static async updateAssurance(id, updateFields) {
        try {
            // Construire dynamiquement la requête SQL
            const setClause = Object.keys(updateFields)
                .map(key => `${key} = ?`)
                .join(', ');

            const values = [...Object.values(updateFields), id];

            const query = `UPDATE adherents SET ${setClause} WHERE id = ?`;
            const [result] = await pool.query(query, values);

            return result.affectedRows;
        } catch (error) {
            console.error('Erreur dans updateAssurance:', error);
            throw error;
        }
    }


    static async update(
        id,
        nom,
        prenom,
        email,
        cour_id,
        groupe_id,
        role,
        phone,
        phone2 = null,
        assurance = null,
        date_validite_assurance = null,
        image = null,
        date_naissance = null,
        type_paiement_assurance = null,
        banque = null,
        numero_compte = null,
        details_paiement = null,
        favorie = 0,
        permission_reservation = null,
        password = null, // Peut être null pour garder l'ancien
        image1 = null,
        image2 = null,
        image3 = null
    ) {
        const finalEmail = email && email.trim() !== '' ? email : null;

        // Récupérer l'ancien email avant la mise à jour
        const [oldAdherentRows] = await pool.query("SELECT email FROM adherents WHERE id = ?", [id]);
        const oldEmail = oldAdherentRows.length > 0 ? oldAdherentRows[0].email : null;

        let query = `UPDATE adherents SET 
        nom = ?, prenom = ?, email = ?, ecole_id = ?, groupe_id = ?, role = ?, 
        phone = ?, phone2 = ?, assurance = ?, date_validite_assurance = ?, 
        date_naissance = ?, type_paiement_assurance = ?, banque = ?, 
        numero_compte = ?, details_paiement = ?, favorie = ?,
        permission_reservation = IFNULL(?, permission_reservation)`;

        let params = [
            nom, prenom, finalEmail, cour_id, groupe_id, role, phone, phone2,
            assurance, date_validite_assurance, date_naissance, type_paiement_assurance,
            banque, numero_compte, details_paiement, favorie, permission_reservation
        ];

        // Ajouter le mot de passe seulement s'il est fourni (non null)
        if (password !== null) {
            query += ", password = ?";
            params.push(password);
        }

        // Ajouter les images si elles sont fournies
        if (image !== undefined) {
            query += ", image = ?";
            params.push(image);
        }

        if (image1 !== undefined) {
            query += ", image1 = ?";
            params.push(image1);
        }

        if (image2 !== undefined) {
            query += ", image2 = ?";
            params.push(image2);
        }

        if (image3 !== undefined) {
            query += ", image3 = ?";
            params.push(image3);
        }

        query += " WHERE id = ?";
        params.push(id);

        const [result] = await pool.query(query, params);

        // Mettre à jour l'email et/ou le mot de passe dans la table users
        if (oldEmail) {
            if (password !== null) {
                const hashedPassword = await bcrypt.hash(password, 10);
                if (finalEmail && oldEmail !== finalEmail) {
                    await pool.query("UPDATE users SET email = ?, password = ? WHERE email = ?", [finalEmail, hashedPassword, oldEmail]);
                } else {
                    await pool.query("UPDATE users SET password = ? WHERE email = ?", [hashedPassword, oldEmail]);
                }
            } else if (finalEmail && oldEmail !== finalEmail) {
                await pool.query("UPDATE users SET email = ? WHERE email = ?", [finalEmail, oldEmail]);
            }
        }

        return result.affectedRows;
    }

    // Méthode pour mettre à jour uniquement l'image principale
    static async updateImage(id, image) {
        const [result] = await pool.query(
            "UPDATE adherents SET image = ? WHERE id = ?",
            [image, id]
        );
        return result.affectedRows;
    }

    // Méthode pour mettre à jour un champ image spécifique (image1, image2, image3)
    static async updateImageField(id, fieldName, image) {
        try {
            // Valider que le champ est autorisé
            const allowedFields = ['image1', 'image2', 'image3', 'image'];
            if (!allowedFields.includes(fieldName)) {
                throw new Error(`Champ non autorisé: ${fieldName}`);
            }

            const [result] = await pool.query(
                `UPDATE adherents SET ${fieldName} = ? WHERE id = ?`,
                [image, id]
            );
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }

    // Méthode pour mettre à jour plusieurs images en une fois
    static async updateMultipleImages(id, imagesData) {
        try {
            const { image1, image2, image3, image } = imagesData;

            // Construire dynamiquement la requête
            let query = "UPDATE adherents SET ";
            const params = [];
            const updates = [];

            if (image1 !== undefined) {
                updates.push("image1 = ?");
                params.push(image1);
            }

            if (image2 !== undefined) {
                updates.push("image2 = ?");
                params.push(image2);
            }

            if (image3 !== undefined) {
                updates.push("image3 = ?");
                params.push(image3);
            }

            if (image !== undefined) {
                updates.push("image = ?");
                params.push(image);
            }

            if (updates.length === 0) {
                return 0; // Aucune mise à jour
            }

            query += updates.join(", ") + " WHERE id = ?";
            params.push(id);

            const [result] = await pool.query(query, params);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }

    // Méthode pour récupérer un adhérent avec toutes ses images
    static async getByIdWithAllImages(id) {
        const [rows] = await pool.query(
            "SELECT id, nom, prenom, email, image, image1, image2, image3 FROM adherents WHERE id = ?",
            [id]
        );

        if (rows.length === 0) {
            return null;
        }

        return rows[0];
    }

    // Méthode pour supprimer une image spécifique
    static async deleteImageField(id, fieldName) {
        try {
            const allowedFields = ['image1', 'image2', 'image3', 'image'];
            if (!allowedFields.includes(fieldName)) {
                throw new Error(`Champ non autorisé: ${fieldName}`);
            }

            const [result] = await pool.query(
                `UPDATE adherents SET ${fieldName} = NULL WHERE id = ?`,
                [id]
            );
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }

    static async getAll(limit = null, offset = null) {
        let query = "SELECT * FROM adherents ORDER BY favorie DESC, nom ASC, prenom ASC";
        const params = [];

        if (limit !== null) {
            query += " LIMIT ?";
            params.push(parseInt(limit));
            if (offset !== null) {
                query += " OFFSET ?";
                params.push(parseInt(offset));
            }
        }

        const [rows] = await pool.query(query, params);
        return rows;
    }


    static async getAllEcole() {
        let query = "SELECT *, NULL AS image1, NULL AS image2, NULL AS image3  FROM adherents ORDER BY favorie DESC, nom ASC, prenom ASC";
        const [rows] = await pool.query(query);
        return [{}];
    }
    static async getAllOfAdherents() {
        let query = "SELECT *, NULL AS image , NULL AS image1, NULL AS image2, NULL AS image3  FROM adherents ORDER BY favorie DESC, nom ASC, prenom ASC";
        const [rows] = await pool.query(query);
        return rows;
    }
    static async getById(id) {
        const [adherentRows] = await pool.query(
            "SELECT * FROM adherents WHERE id = ?",
            [id]
        );

        if (!adherentRows[0]) {
            return null;
        }

        const adherent = adherentRows[0];

        // Récupérer les abonnements directs et partagés
        const [allAbonnementsRows] = await pool.query(
            `
            SELECT 
                ab.*,
                'direct' as type_abonnement
            FROM abnmts ab 
            WHERE ab.adherent_id = ?
            
            UNION
            
            SELECT 
                ab.*,
                'partage' as type_abonnement
            FROM pack p
            JOIN abnmts ab ON p.abnmts_id = ab.id
            WHERE p.adherent_id = ?
              AND ab.adherent_id != ?
            
            ORDER BY date_debut ASC
        `,
            [id, id, id]
        );

        // Récupérer TOUTES les sessions de l'adhérent via la table reservation_aderent
        const [allSessions] = await pool.query(
            `
        SELECT 
            r.id,
            r.jour,
            r.creneau,
            r.terrain,
            r.idEmplacement,
            e.nom as emplacement_nom,
            r.client,
            r.statut,
            r.created_at as reservation_created_at,
            STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') as date_reservation,
            ra.present,
            ra.group_id,
            ra.cour_id,
            ra.created_at as reservation_aderent_created_at
        FROM reservation_aderent ra
        INNER JOIN reservation r ON ra.reservation_id = r.id
        INNER JOIN emplacements e ON r.idEmplacement = e.id
        WHERE ra.aderent_id = ?
        ORDER BY date_reservation ASC, r.creneau
        `,
            [id]
        );

        // Récupérer les informations pack_categorie pour chaque abonnement
        const abonnementsWithDetails = await Promise.all(
            allAbonnementsRows.map(async (abonnement) => {
                // Récupérer le nombre de séances du pack
                const [packCategorieRows] = await pool.query(
                    `SELECT nombre_seances FROM pack_categorie WHERE id = ?`,
                    [abonnement.pack_categorie_id]
                );
                const nombreSeances = packCategorieRows[0]?.nombre_seances || 0;

                // Récupérer les infos du groupe
                const [groupeRows] = await pool.query(
                    `SELECT g.*, e.nom as ecole_nom FROM \`groups\` g
                 LEFT JOIN ecoles e ON g.ecole_id = e.id
                 WHERE g.id = ?`,
                    [abonnement.groupe_id]
                );
                const groupe = groupeRows[0] || null;

                // Récupérer les infos du cours
                const [coursRows] = await pool.query(
                    `SELECT * FROM cours WHERE id = ?`,
                    [abonnement.cours_id]
                );
                const cours = coursRows[0] || null;

                return {
                    ...abonnement,
                    nombre_seances: nombreSeances,
                    groupe,
                    cours,
                    seances_utilisees: 0 // compteur temporaire
                };
            })
        );

        // Trier les abonnements par date de début
        const sortedAbonnements = abonnementsWithDetails.sort((a, b) =>
            new Date(a.date_debut) - new Date(b.date_debut)
        );

        // Répartir les sessions entre les abonnements
        const sessionsWithAssignment = allSessions.map(session => {
            const sessionDate = new Date(session.date_reservation);

            // Trouver l'abonnement dont la période contient cette session ET qui a encore des places
            let assignedAbonnement = null;

            for (const abonnement of sortedAbonnements) {
                const abonnementDebut = new Date(abonnement.date_debut);
                const abonnementFin = new Date(abonnement.date_fin);

                // Vérifier si la session est dans la période de l'abonnement ET dans le même groupe
                const groupMatch = !abonnement.groupe_id || !session.group_id || String(session.group_id) === String(abonnement.groupe_id);
                if (sessionDate >= abonnementDebut && sessionDate <= abonnementFin && groupMatch) {
                    // Vérifier si l'abonnement a encore des séances disponibles
                    if (abonnement.seances_utilisees < abonnement.nombre_seances) {
                        assignedAbonnement = abonnement;
                        abonnement.seances_utilisees++;
                        break;
                    }
                    // Si l'abonnement est plein, on continue pour chercher le suivant
                }
            }

            // Si aucun abonnement trouvé, chercher le premier abonnement non plein (même hors période)
            if (!assignedAbonnement) {
                for (const abonnement of sortedAbonnements) {
                    const groupMatch = !abonnement.groupe_id || !session.group_id || String(session.group_id) === String(abonnement.groupe_id);
                    if (groupMatch && abonnement.seances_utilisees < abonnement.nombre_seances) {
                        assignedAbonnement = abonnement;
                        abonnement.seances_utilisees++;
                        break;
                    }
                }
            }

            return {
                ...session,
                assigned_abonnement_id: assignedAbonnement ? assignedAbonnement.id : null,
                assigned_abonnement_debut: assignedAbonnement ? assignedAbonnement.date_debut : null,
                assigned_abonnement_fin: assignedAbonnement ? assignedAbonnement.date_fin : null
            };
        });

        // Construire la réponse pour chaque abonnement
        const abonnementsResponse = sortedAbonnements.map(abonnement => {
            // Filtrer les sessions assignées à cet abonnement
            const sessionsForAbonnement = sessionsWithAssignment.filter(
                s => s.assigned_abonnement_id === abonnement.id
            );

            const seancesConsommees = sessionsForAbonnement.filter(s => s.present === 1).length;
            const seancesRestantes = abonnement.nombre_seances - seancesConsommees;

            // Construire l'objet currentAdherent
            const currentAdherent = {
                id: adherent.id,
                nom_adherent: adherent.nom,
                prenom: adherent.prenom,
                email: adherent.email,
                phone: adherent.phone,
                phone2: adherent.phone2,
                image: adherent.image,
                date_naissance: adherent.date_naissance,
                assurance: adherent.assurance,
                date_validite_assurance: adherent.date_validite_assurance,
                role: adherent.role,
                archiver: adherent.archiver,
                favorie: adherent.favorie,
                role_adherent: 'current',
                is_current: true,
                is_principal: true,
                adherent_group_id: abonnement.groupe_id,
                groupe: abonnement.groupe,
                sessions: sessionsForAbonnement.map(s => ({
                    id: s.id,
                    jour: s.jour,
                    creneau: s.creneau,
                    terrain: s.terrain,
                    emplacement_nom: s.emplacement_nom,
                    date_reservation: s.date_reservation,
                    statut_presence: s.present === 1 ? 'Présent' : (s.present === 0 ? 'Absent' : 'Pas encore enregistré')
                })),
                seances_consommees: seancesConsommees
            };

            return {
                id: abonnement.id,
                adherent_id: abonnement.adherent_id,
                date_debut: abonnement.date_debut,
                date_fin: abonnement.date_fin,
                durer_mois: abonnement.durer_mois,
                nombre_activiter: abonnement.nombre_activiter,
                nombre_de_personne: abonnement.nombre_de_personne,
                prix_ttc: abonnement.prix_ttc,
                remise: abonnement.remise,
                created_at: abonnement.created_at,
                type_paiement: abonnement.type_paiement,
                avance_paiement: abonnement.avance_paiement,
                pack_categorie_id: abonnement.pack_categorie_id,
                updated_at: abonnement.updated_at,
                type_abonnement: abonnement.type_abonnement,
                adherent_principal: null,
                cours: abonnement.cours,
                groupe: abonnement.groupe,
                nombre_seances: abonnement.nombre_seances,
                seances_consommees: seancesConsommees,
                seances_restantes: seancesRestantes,
                currentAdherent: currentAdherent,
                atherAdheren: [],
                allAdherenByabnmts: [currentAdherent]
            };
        });

        adherent.abonnements = abonnementsResponse;
        adherent.a_des_abonnements = abonnementsResponse.length > 0;

        return adherent;
    }

    static async getAllNames() {
        const [rows] = await pool.query(
            'SELECT id, CONCAT(prenom, " ", nom) AS full_name, image FROM adherents ORDER BY nom, prenom'
        );
        return rows;
    }

    static async getByGroupAndDate(groupId, date) {
        const [rows] = await pool.query(
            `
        SELECT 
            a.id,
            a.nom,
            a.prenom,
            a.email,
            a.password,
            a.assurance,
            a.date_validite_assurance,
            a.role,
            a.phone,
            a.phone2,
            a.created_at,
            a.updated_at,
            a.archiver,
            a.date_naissance,
            a.type_paiement_assurance,
            a.banque,
            a.numero_compte,
            a.details_paiement,
            a.image,
            a.image1,
            a.image2,
            a.image3,
            a.favorie,
            p.ecole_id as activite_ecole_id,
            p.group_id as activite_group_id,
            ab.id as abonnement_id,
            ab.date_debut,
            ab.date_fin as date_expiration_abonnement,
            ab.remarque as remarque,
            ab.prix_ttc,
            ab.avance_paiement,
            pc.nombre_seances,
            (
                SELECT COUNT(ra.present)
                FROM reservation_aderent ra
                JOIN reservation r ON ra.reservation_id = r.id
                WHERE ra.aderent_id = a.id
                  AND ra.group_id = p.group_id
                  AND ra.present = 1
                  AND STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') BETWEEN ab.date_debut AND ab.date_fin
            ) as seances_consommees,
            CASE 
                WHEN ab.avance_paiement >= ab.prix_ttc THEN 'payer'
                ELSE 'non payer'
            END AS statut_paiement
        FROM adherents a
        INNER JOIN pack p ON a.id = p.adherent_id
        INNER JOIN abnmts ab ON ab.id = p.abnmts_id
        LEFT JOIN pack_categorie pc ON ab.pack_categorie_id = pc.id
        WHERE p.group_id = ?
          AND ? BETWEEN ab.date_debut AND ab.date_fin
          AND a.archiver = 0
        ORDER BY a.favorie DESC, a.nom ASC, a.prenom ASC
        `,
            [groupId, date]
        );
        return rows;
    }

    static async getByGroupAndCourse(groupId, idCour) {
        const [rows] = await pool.query(
            `
WITH 
-- 1. Récupérer le dernier abonnement (direct OU partagé) pour CHAQUE adhérent
derniers_abonnements_par_adherent AS (
    SELECT 
        a.id AS adherent_id,
        COALESCE(last_abn.id, ap_da.id) AS id_abonnement, -- ID du dernier abonnement trouvé
        COALESCE(last_abn.date_debut, ap_da.date_debut) AS date_debut,
        COALESCE(last_abn.date_fin, ap_da.date_fin) AS date_fin,
        COALESCE(last_abn.prix_ttc, ap_da.prix_ttc) AS prix_ttc,
        COALESCE(last_abn.avance_paiement, ap_da.avance_paiement) AS avance_paiement,
        -- Récupérer les infos du "principal" pour le statut 'abonner avec...'
        ap.adherent_principal_id,
        ap.adherent_principal_nom,
        ap.adherent_principal_prenom,
        -- Classifier l'abonnement pour savoir s'il est direct ou partagé
        CASE 
            WHEN last_abn.id IS NOT NULL THEN 'direct'
            ELSE 'partage'
        END AS type_abonnement,
        -- Numéro de ligne pour chaque abonnement de l'adhérent, du plus récent au plus ancien
        ROW_NUMBER() OVER (
            PARTITION BY a.id 
            ORDER BY COALESCE(last_abn.date_debut, ap_da.date_debut) DESC
        ) as rn
    FROM adherents a
    -- Jointure pour l'abonnement DIRECT le plus récent
    LEFT JOIN (
        SELECT ab.*, ROW_NUMBER() OVER (PARTITION BY adherent_id ORDER BY date_debut DESC) as rn
        FROM abnmts ab
    ) last_abn ON a.id = last_abn.adherent_id AND last_abn.rn = 1
    -- Jointure pour les abonnements PARTAGES
    LEFT JOIN (
        SELECT 
            p.abnmts_id as abonnement_id,
            p.adherent_id as adherent_secondaire_id,
            a_princ.id as adherent_principal_id,
            a_princ.nom as adherent_principal_nom,
            a_princ.prenom as adherent_principal_prenom,
            ROW_NUMBER() OVER (PARTITION BY p.adherent_id ORDER BY p.abnmts_id DESC) as rn_partage
        FROM pack p
        JOIN adherents a_princ ON p.adherent_id = a_princ.id
        WHERE p.group_id = ? AND p.ecole_id = ?
    ) ap ON a.id = ap.adherent_secondaire_id AND ap.rn_partage = 1
    -- Jointure pour les détails de l'abonnement partagé
    LEFT JOIN abnmts ap_da ON ap.abonnement_id = ap_da.id
    WHERE a.groupe_id = ? AND a.ecole_id = ?
),
-- 2. Filtrer pour ne garder que le plus récent (rn = 1)
dernier_abonnement_unique AS (
    SELECT *
    FROM derniers_abonnements_par_adherent
    WHERE rn = 1
)

-- 3. Requête finale avec toutes les colonnes
SELECT DISTINCT 
    a.id,
    a.nom,
    a.prenom,
    a.email,
    a.phone,
    a.phone2,
    a.date_naissance,
    a.role,
    a.image,
    a.image1,
    a.image2,
    a.image3,
    a.created_at,
    a.updated_at,
    a.archiver,
    a.favorie,
    e.nom AS ecole_nom,
    CASE 
        -- Si l'adhérent a un abonnement direct (le plus récent)
        WHEN du.type_abonnement = 'direct' THEN 
            CASE 
                WHEN du.date_fin < CURDATE() THEN 
                    CASE 
                        WHEN du.avance_paiement >= du.prix_ttc THEN 'expirer_payer'
                        ELSE 'expirer_non_payer'
                    END
                ELSE 
                    CASE 
                        WHEN du.avance_paiement >= du.prix_ttc THEN 'nonexpirer_payer'
                        ELSE 'nonexpirer_non_payer'
                    END
            END
        -- Si l'adhérent partage un abonnement (le plus récent)
        WHEN du.type_abonnement = 'partage' THEN 
            CONCAT('abonner avec ', du.adherent_principal_nom, ' ', du.adherent_principal_prenom)
        -- Sinon, sans abonnement
        ELSE 'sans_abonnement'
    END AS statut_abonnement,
    
    -- ID de l'abonnement (le plus récent)
    du.id_abonnement,
    
    -- Détails de l'abonnement (le plus récent)
    du.date_debut AS dernier_date_debut,
    du.date_fin AS dernier_date_fin,
    du.prix_ttc AS dernier_prix_ttc,
    du.avance_paiement AS dernier_avance_paiement,
    
    -- Informations sur l'adhérent principal si partage d'abonnement
    du.adherent_principal_id,
    du.adherent_principal_nom,
    du.adherent_principal_prenom

FROM adherents a
JOIN ecoles e ON a.ecole_id = e.id 
JOIN dernier_abonnement_unique du ON a.id = du.adherent_id
WHERE a.groupe_id = ?
AND a.ecole_id = ?
ORDER BY a.favorie DESC, a.nom ASC, a.prenom ASC
        `,
            [groupId, idCour, groupId, idCour, groupId, idCour]
        );
        return rows;
    }

    ///////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    static async delete(id) {
        const [result] = await pool.query("DELETE FROM adherents WHERE id = ?", [id]);
        return result.affectedRows;
    }

    static async countAll() {
        const [rows] = await pool.query("SELECT COUNT(*) AS total FROM adherents");
        return rows[0].total;
    }

    static async archive(id) {
        try {
            const [result] = await pool.execute(
                'UPDATE adherents SET archiver = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [id]
            );
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }

    static async unarchive(id) {
        try {
            const [result] = await pool.execute(
                'UPDATE adherents SET archiver = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [id]
            );
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }

    // Méthode pour basculer le favori d'un adhérent
    static async toggleFavorie(id) {
        try {
            const [result] = await pool.execute(
                'UPDATE adherents SET favorie = IF(favorie = 1, 0, 1), updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [id]
            );
            // Récupérer la nouvelle valeur
            const [rows] = await pool.query('SELECT favorie FROM adherents WHERE id = ?', [id]);
            return { affectedRows: result.affectedRows, favorie: rows[0]?.favorie };
        } catch (error) {
            throw error;
        }
    }

    // Méthode pour obtenir les adhérents par groupe
    static async getByGroupId(groupId) {
        const [rows] = await pool.query(
            "SELECT * FROM adherents WHERE groupe_id = ? AND archiver = 0",
            [groupId]
        );
        return rows;
    }

    // Méthode pour obtenir les adhérents par école
    static async getByEcoleId(ecoleId) {
        const [rows] = await pool.query(
            "SELECT * FROM adherents WHERE ecole_id = ? AND archiver = 0",
            [ecoleId]
        );
        return rows;
    }

    // Méthode pour rechercher des adhérents par nom ou prénom
    static async searchByName(searchTerm) {
        const [rows] = await pool.query(
            "SELECT * FROM adherents WHERE (nom LIKE ? OR prenom LIKE ?) AND archiver = 0",
            [`%${searchTerm}%`, `%${searchTerm}%`]
        );
        return rows;
    }

    // Méthode pour vérifier si un email existe déjà
    static async emailExists(email, excludeId = null) {
        let query = "SELECT COUNT(*) as count FROM adherents WHERE email = ?";
        const params = [email];

        if (excludeId) {
            query += " AND id != ?";
            params.push(excludeId);
        }

        const [rows] = await pool.query(query, params);
        return rows[0].count > 0;
    }

    // Méthode pour obtenir le nombre total d'adhérents archivés
    static async countArchived() {
        const [rows] = await pool.query("SELECT COUNT(*) AS total FROM adherents WHERE archiver = 1");
        return rows[0].total;
    }

    // Méthode pour obtenir le nombre total d'adhérents non archivés
    static async countActive() {
        const [rows] = await pool.query("SELECT COUNT(*) AS total FROM adherents WHERE archiver = 0");
        return rows[0].total;
    }

    // Méthode pour changer l'école et le groupe d'un adhérent
    static async changeGroupe(id, newEcoleId, newGroupeId) {
        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();

            // 1. Mettre à jour la table adherents
            await conn.execute(
                'UPDATE adherents SET ecole_id = ?, groupe_id = ? WHERE id = ?',
                [newEcoleId, newGroupeId, id]
            );

            // 2. Mettre à jour la table group_adherent
            // await conn.execute(
            //     'UPDATE group_adherent SET group_id = ?, cours_id = ? WHERE adherent_id = ?',
            //     [newGroupeId, newEcoleId, id]
            // );
            // 3. Mettre à jour la table pack
            // await conn.execute(
            //     'UPDATE pack SET ecole_id = ?, group_id = ? WHERE adherent_id = ?',
            //     [newEcoleId, newGroupeId, id]
            // );

            // 4. Mettre à jour la table abnmts
            // await conn.execute(
            //     'UPDATE abnmts SET cours_id = ?, groupe_id = ? WHERE adherent_id = ?',
            //     [newEcoleId, newGroupeId, id]
            // );

            await conn.commit();
            return true;
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    }

    static async getReservationsByAdherentId(id) {
        const [rows] = await pool.query(
            `WITH reservations_avec_date AS (
                SELECT 
                    r.*,
                    STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') as date_reservation
                FROM reservation r
            )
            SELECT 
                r.id as reservation_id,
                r.jour,
                r.creneau,
                r.terrain,
                r.statut,
                e.nom as emplacement_nom,
                g.nom as groupe_nom,
                ec.nom as cours_nom,
                CASE 
                    WHEN ra.present = 1 THEN 'Présent'
                    WHEN ra.present = 0 THEN 'Absent'
                    ELSE 'Non enregistré'
                END as statut_presence,
                ab.date_debut,
                ab.date_fin
            FROM reservations_avec_date r
            INNER JOIN emplacements e ON r.idEmplacement = e.id
            INNER JOIN \`groups\` g ON (r.client LIKE CONCAT('%', g.nom, '%') OR r.client LIKE CONCAT('%', g.id, '%'))
            INNER JOIN ecoles ec ON g.ecole_id = ec.id
            INNER JOIN adherents a ON a.groupe_id = g.id
            LEFT JOIN reservation_aderent ra ON r.id = ra.reservation_id AND ra.aderent_id = a.id
            LEFT JOIN pack p ON a.id = p.adherent_id AND g.id = p.group_id AND ec.id = p.ecole_id
            LEFT JOIN abnmts ab ON p.abnmts_id = ab.id
            WHERE a.id = ?
            AND r.date_reservation BETWEEN ab.date_debut AND ab.date_fin
            ORDER BY r.date_reservation DESC, r.creneau;`,
            [id]
        );
        return rows;
    }

    // Récupérer les informations de cours/groupe/école d'un adhérent
    static async getCoursInfoById(id) {
        const [rows] = await pool.query(
            `SELECT 
                a.id,
                a.ecole_id,
                a.groupe_id
            FROM adherents a
            WHERE a.id = ?`,
            [id]
        );

        if (rows.length === 0) {
            return null;
        }

        return rows[0];
    }
}

export default Adherent;