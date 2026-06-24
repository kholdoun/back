import { config } from "dotenv";
import pool from "../config/db.js";



// Créer une nouvelle réservation (modifié avec banque)
import axios from 'axios';


//Configuration VAMOS de production
const VAMOS_CONFIG_PROD = {
  baseUrl: 'https://vamos-webapi-chc2ejhfh4dndsdb.italynorth-01.azurewebsites.net/api/v2',
  clientId: '5DB37AC2-FAB0-4588-A7AB-13CAAD8C69F9',
  facilityId: '344',
  terrainCharAt: 2,
  terrainCharAtTF: 1,
  credentials: {
    email: "contact@vamossport.net",
    password: "@Vamos510",
    platform: 1
  }
};

// Configuration VAMOS de développement
const VAMOS_CONFIG_DEV = {
  baseUrl: 'https://vamos-staging-webapi-bqbqahgpdqd9gwec.italynorth-01.azurewebsites.net/api/v1',
  clientId: '099F89B0-1148-40F8-B4A4-81E0D6B73141',
  facilityId: '10163',
  terrainCharAt: 1,
  terrainCharAtTF: 2,
  credentials: {
    email: "ahmedmahjoub120321+admin-vs@gmail.com",
    password: "@VsStaging1!**",
    platform: 1
  }
};




// Sélectionner la configuration en fonction de l'environnement
const VAMOS_CONFIG = process.env.NODE_ENV === 'production' ? VAMOS_CONFIG_PROD : VAMOS_CONFIG_DEV;

// Fonction pour authentifier auprès de VAMOS
const authenticateVamos = async () => {
  try {
    const response = await axios.post(
      `${VAMOS_CONFIG.baseUrl}/authentication/login`,
      VAMOS_CONFIG.credentials,
      {
        headers: {
          'X-Client-Id': VAMOS_CONFIG.clientId,
          'Content-Type': 'application/json'
        }
      }
    );
    // console.log("response.data.accessToken" , response.data.accessToken)
    return response.data.accessToken;
  } catch (error) {
    throw new Error(`Échec d'authentification VAMOS: ${error.message}`);
  }
};



// Fonction pour trouver et réserver un slot VAMOS
const reserveVamosSlot = async (dateDeReservation, clientName, sportId, terrain) => {
  try {

    // console.log("sportId", sportId)

    // 1. Authentifier auprès de VAMOS
    const accessToken = await authenticateVamos();

    // 2. Récupérer tous les slots avec sportId dynamique
    const response = await axios.get(
      `${VAMOS_CONFIG.baseUrl}/slots/facility/${VAMOS_CONFIG.facilityId}/sport/${sportId}?coachingAcademy=false&fullHistory=false`,
      {
        headers: {
          'X-Client-Id': VAMOS_CONFIG.clientId,
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );

    // console.log("terrainterrain" , terrain)

    const allSlots = response.data;


    // 3. Trouver le slot correspondant à la dateDeReservation (status = 0)
    const targetSlot = allSlots.find(slot => {
      return slot.endTime === dateDeReservation && slot.abbreviation.charAt(VAMOS_CONFIG.terrainCharAt) === terrain.charAt(1) && slot.status === 0 ||
        slot.endTime === dateDeReservation && slot.abbreviation.charAt(VAMOS_CONFIG.terrainCharAtTF) === "T" && slot.status === 0 ||
        slot.endTime === dateDeReservation && slot.abbreviation.charAt(VAMOS_CONFIG.terrainCharAtTF) === "F" && slot.status === 0
    });

    if (!targetSlot) {

      return {
        success: false,
        error: `Aucun slot libre trouvé sur VAMOS pour la date ${dateDeReservation}`,
        slotId: null,
        sportId: sportId
      };
    }




    // 4. Réserver le slot via l'API VAMOS
    const bookingResponse = await axios.put(
      `${VAMOS_CONFIG.baseUrl}/facilities/${VAMOS_CONFIG.facilityId}/slots/${targetSlot.slotId}`,
      {
        status: 1,
        clientName: clientName || "Client non spécifié",
        until: dateDeReservation
      },
      {
        headers: {
          'X-Client-Id': VAMOS_CONFIG.clientId,
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (bookingResponse.status === 204) {
      return {
        success: true,
        slotId: targetSlot.slotId,
        sportId: sportId,
        message: "Slot réservé avec succès sur VAMOS"
      };
    } else {
      return {
        success: false,
        error: `Échec de la réservation VAMOS (status: ${bookingResponse.status})`,
        slotId: null,
        sportId: sportId
      };
    }

  } catch (error) {

    return {
      success: false,
      error: `Erreur VAMOS: ${error.message}`,
      slotId: null,
      sportId: sportId || null
    };
  }
};

export const addNewReservation = async (req, res) => {
  try {
    const {
      idEmplacement,
      terrain,
      type,
      jour,
      creneau,
      client,
      telephone,
      remarque,
      avance = 0,
      prixTotal = 0,
      type_paiement = 'espece',
      numero_compte = null,
      date_dechiance = null,
      nom = null,
      banque = null,
      dateDeReservation,
      sportId
    } = req.body;

    // console.log("sportIdddddddddddddddddddd", sportId)

    const statut = 'réservé';

    // VÉRIFICATION : Si client est vide, on rejette la requête
    if (!client || client.trim() === "") {
      return res.status(400).json({
        message: 'Le nom du client est obligatoire pour créer une réservation',
        error: 'CLIENT_REQUIRED'
      });
    }

    // Convertir la date ISO en format MySQL DATE (YYYY-MM-DD)
    let formattedDate = null;
    if (date_dechiance) {
      const date = new Date(date_dechiance);
      if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        formattedDate = `${year}-${month}-${day}`;
      }
    }

    // Étape 1: Tenter de réserver le slot VAMOS (seulement pour certains emplacements)
    let vamosResult = null;
    const synchronizedEmplacements = [96, 97, 98];

    // console.log("zzzzzzzzdateDeReservation" , dateDeReservation)
    // console.log("zzzzzzzclient" , client)
    // console.log("zzzzzzsportId" , sportId)
    // console.log("zzzzzzzterrain" , terrain)

    if (dateDeReservation && synchronizedEmplacements.includes(Number(idEmplacement))) {
      try {
        vamosResult = await reserveVamosSlot(dateDeReservation, client, sportId, terrain);
      } catch (vamosError) {
        // On continue avec la création locale malgré l'erreur VAMOS
      }
    }

    // Étape 2: Créer la réservation dans notre base de données
    const [result] = await pool.execute(
      `INSERT INTO reservation 
      (idEmplacement, terrain, type, jour, creneau, client, telephone, remarque, statut, avance, prixTotal, type_paiement, numero_compte, date_dechiance, nom, banque) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [idEmplacement, terrain, type, jour, creneau, client, telephone, remarque, statut, avance, prixTotal, type_paiement, numero_compte, formattedDate, nom, banque]
    );

    // Étape 3: Retourner la réponse avec les informations VAMOS
    const responseData = {
      id: result.insertId,
      idEmplacement,
      terrain,
      type,
      jour,
      creneau,
      client,
      telephone,
      remarque,
      statut,
      avance,
      prixTotal,
      type_paiement,
      numero_compte,
      date_dechiance: formattedDate,
      nom,
      banque
    };

    // Ajouter les informations VAMOS à la réponse
    if (vamosResult) {
      responseData.vamosReservation = {
        success: vamosResult.success,
        slotId: vamosResult.slotId,
        message: vamosResult.message || vamosResult.error,
        dateDeReservation
      };
    }

    res.status(201).json(responseData);
  } catch (err) {
    // Gestion des erreurs
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Ce créneau est déjà réservé',
        vamosReservation: vamosResult ? {
          success: vamosResult.success,
          slotId: vamosResult.slotId,
          message: vamosResult.message || vamosResult.error
        } : null
      });
    }


    // Retourner l'erreur avec les informations VAMOS si disponibles
    res.status(500).json({
      message: 'Erreur serveur',
      error: err.message,
      vamosReservation: vamosResult ? {
        success: vamosResult.success,
        slotId: vamosResult.slotId,
        message: vamosResult.message || vamosResult.error
      } : null
    });
  }
};

export const getSynchronization = async (req, res) => {

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { weekRange, sportId, idEmplacement, type = "passager", statut = "réservé" } = req.body;

    if (!weekRange || !sportId || !idEmplacement) {
      return res.status(400).json({
        error: "Les paramètres weekRange, sportId et idEmplacement sont requis"
      });
    }

    // Parser l'intervalle
    const [startStr, endStr] = weekRange.split(' - ');
    const [d1, m1, y1] = startStr.split('/').map(Number);
    const [d2, m2, y2] = endStr.split('/').map(Number);

    const startDate = new Date(y1, m1 - 1, d1);
    const endDate = new Date(y2, m2 - 1, d2, 23, 59, 59, 999);

    // Authentifier VAMOS
    const accessToken = await authenticateVamos();

    const response = await axios.get(
      `${VAMOS_CONFIG.baseUrl}/slots/facility/${VAMOS_CONFIG.facilityId}/sport/${sportId}?coachingAcademy=false&fullHistory=false`,
      {
        headers: {
          'X-Client-Id': VAMOS_CONFIG.clientId,
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );

    const reservedSlots = response.data.filter(slot => {
      if (slot.status !== 1) return false;
      const slotDate = new Date(slot.startTime);
      return slotDate >= startDate && slotDate <= endDate;
    });

    const results = [];

    // Pour chaque slot
    for (const slot of reservedSlots) {
      const startTime = new Date(slot.startTime);
      const endTime = new Date(slot.endTime);

      // Formater date
      const jour = startTime.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });

      // Formater créneau avec 'h' pour les deux parties
      const formatTime = (date) => {
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}h${minutes}`;
      };

      // Format final: "08h00-09h30" (pas de :, que des h)
      const creneau = `${formatTime(startTime)}-${formatTime(endTime)}`;

      // console.log("slot" , slot) 

      // Déterminer terrain
      const terrainMatch = slot.abbreviation.charAt(slot.abbreviation.slice(-1));
      let terrain = `T${terrainMatch}`;
      if (terrainMatch === "T" || terrainMatch === "F") {
        terrain = `T1`;
      }
      if (terrain === "TP") {
        terrain = `T1`;
      }

      // console.log("terrain" , terrain)  

      // console.log("slot" , slot.abbreviation)
      // console.log("VAMOS_CONFIG" , VAMOS_CONFIG.terrainCharAt)
      // console.log("terrainMatch" , terrainMatch)
      // console.log("terrain" , terrainMatch)

      // Client
      let client = slot.clientName || "";
      if (!client && slot.abbreviation.includes('-')) {
        const parts = slot.abbreviation.split('-');
        if (parts.length > 1) {
          client = parts[1].trim().split('(')[0].trim();
        }
      }

      if (!client || client.trim() === "") {
        client = "Client VAMOS";
      }

      // Vérifier doublon
      const [existing] = await connection.execute(
        `SELECT id FROM reservation 
         WHERE idEmplacement = ? 
         AND jour = ? 
         AND creneau = ? 
         AND terrain = ?`,
        [idEmplacement, jour, creneau, terrain]
      );

      if (existing.length > 0) {
        results.push({
          slotId: slot.slotId,
          status: 'skipped',
          reason: 'Déjà existant',
          existingId: existing[0].id
        });
        continue;
      }

      // Insérer
      const [insertResult] = await connection.execute(
        `INSERT INTO reservation 
        (idEmplacement, terrain, type, jour, creneau, client, telephone, remarque, statut, avance, prixTotal, type_paiement) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          idEmplacement,
          terrain,
          type,
          jour,
          creneau,
          client,
          slot.clientPhoneNumber || "",
          slot.remarks || `VAMOS ${slot.slotId}`,
          statut,
          0,
          slot.amount || 0,
          'espece'
        ]
      );

      results.push({
        slotId: slot.slotId,
        status: 'inserted',
        reservationId: insertResult.insertId,
        client: client,
        jour: jour,
        creneau: creneau
      });
    }

    await connection.commit();

    res.json({
      success: true,
      total: reservedSlots.length,
      inserted: results.filter(r => r.status === 'inserted').length,
      skipped: results.filter(r => r.status === 'skipped').length,
      results: results
    });

  } catch (error) {
    await connection.rollback();
    res.status(500).json({ error: error.message });
  } finally {
    connection.release();
  }
};

// Dupliquer une réservation (modifié)
export const addDupliquer = async (req, res) => {
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { reservationId } = req.params;
    const { dateFin } = req.body; // Date de fin reçue dans le body

    // Validation de la date de fin
    if (!dateFin) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: 'La date de fin est requise'
      });
    }

    const endDate = new Date(dateFin);
    if (isNaN(endDate.getTime())) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: 'Format de date invalide'
      });
    }

    const [reservations] = await conn.query(
      'SELECT * FROM reservation WHERE id = ?',
      [reservationId]
    );

    if (reservations.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée'
      });
    }

    const originalReservation = reservations[0];
    const originalDate = new Date(originalReservation.jour.split(' ')[1].split('/').reverse().join('-')).toISOString();

    const synchronizedEmplacements = [96, 97, 98];
    const isSynchronized = synchronizedEmplacements.includes(Number(originalReservation.idEmplacement));
    let sportId = 1;

    if (isSynchronized) {
      const [emplacements] = await conn.query('SELECT nom FROM emplacements WHERE id = ?', [originalReservation.idEmplacement]);
      const emplacementName = emplacements.length > 0 ? emplacements[0].nom : '';
      if (emplacementName.toLowerCase().includes('football')) {
        sportId = 2;
      }
      if (emplacementName.toLowerCase().includes('tennis')) {
        sportId = 3;
      }
    }

    function formatFrenchDate(date) {
      const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
      const dayName = days[date.getDay()];
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${dayName} ${day}/${month}/${year}`;
    }

    const allDates = [];
    let currentDate = new Date(originalDate);
    currentDate.setDate(currentDate.getDate() + 7); // Commence une semaine après la date originale

    // Générer les dates jusqu'à la date de fin spécifiée
    while (currentDate <= endDate) {
      allDates.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 7); // Ajoute 7 jours à chaque itération
    }

    const createdReservations = [];
    for (const date of allDates) {
      const formattedDate = formatFrenchDate(date);

      const [existing] = await conn.query(
        'SELECT id FROM reservation WHERE idEmplacement = ? AND terrain = ? AND jour = ? AND creneau = ?',
        [
          originalReservation.idEmplacement,
          originalReservation.terrain,
          formattedDate,
          originalReservation.creneau
        ]
      );

      if (existing.length === 0) {
        let vamosReservationObject = null;
        if (isSynchronized) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');

          const heureFinMatch = originalReservation.creneau.match(/-(\d{2})h(\d{2})/);
          let dateDeReservation = null;
          if (heureFinMatch) {
            const heures = heureFinMatch[1];
            const minutes = heureFinMatch[2];
            dateDeReservation = `${year}-${month}-${day}T${heures}:${minutes}:00`;
          }

          // console.log("dateDeReservation" , dateDeReservation)
          // console.log("client" , originalReservation.client)
          // console.log("sportId" , sportId)
          // console.log("terrain" , originalReservation.terrain)

          // if (dateDeReservation) {
          try {
            const vamosResult = await reserveVamosSlot(dateDeReservation, originalReservation.client, sportId, originalReservation.terrain);
            if (vamosResult && vamosResult.success) {
              vamosReservationObject = {
                success: vamosResult.success,
                slotId: vamosResult.slotId,
                message: vamosResult.message || vamosResult.error,
                dateDeReservation
              };
            }
          } catch (vamosError) {
            // On continue avec la création locale malgré l'erreur VAMOS
            console.error(`Erreur VAMOS lors de la duplication: ${vamosError.message}`);
          }
          //}
        }

        const [newReservation] = await conn.execute(
          'INSERT INTO reservation (idEmplacement, terrain, type, jour, creneau, client, telephone, remarque, statut) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            originalReservation.idEmplacement,
            originalReservation.terrain,
            originalReservation.type,
            formattedDate,
            originalReservation.creneau,
            originalReservation.client,
            originalReservation.telephone,
            originalReservation.remarque,
            originalReservation.statut || 'réservé'
          ]
        );

        if (originalReservation.group_id) {
          await conn.execute(
            'INSERT INTO group_adherent (group_id, reservation_id) VALUES (?, ?)',
            [originalReservation.group_id, newReservation.insertId]
          );
        }

        createdReservations.push({
          id: newReservation.insertId,
          date: formattedDate,
          creneau: originalReservation.creneau,
          vamosReservation: vamosReservationObject
        });
      }
    }

    await conn.commit();

    res.status(201).json({
      success: true,
      message: `Réservation dupliquée tous les 7 jours jusqu'au ${formatFrenchDate(endDate)}`,
      originalReservation: {
        id: originalReservation.id,
        jour: formatFrenchDate(new Date(originalDate)),
        jourOriginal: originalReservation.jour,
        creneau: originalReservation.creneau,
        client: originalReservation.client,
        telephone: originalReservation.telephone,
        remarque: originalReservation.remarque
      },
      createdReservations,
      totalDatesGenerated: allDates.length,
      dateDebut: formatFrenchDate(new Date(originalDate)),
      dateFin: formatFrenchDate(endDate)
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la duplication',
      error: err.message,
      code: err.code
    });
  } finally {
    conn.release();
  }
};

// Fonction pour libérer un slot VAMOS
const freeVamosSlot = async (slotId, dateDeReservation, sportId) => {
  try {

    // 1. Authentifier auprès de VAMOS
    const accessToken = await authenticateVamos();

    // 2. Libérer le slot via l'API VAMOS (même requête mais status: 0)
    const response = await axios.put(
      `${VAMOS_CONFIG.baseUrl}/facilities/${VAMOS_CONFIG.facilityId}/slots/${slotId}`,
      {
        status: 0, // ← Changé de 1 à 0 pour libérer le slot
        clientName: "", // Nom vide car slot libéré
        until: dateDeReservation
      },
      {
        headers: {
          'X-Client-Id': VAMOS_CONFIG.clientId,
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.status === 204) {
      return {
        success: true,
        slotId: slotId,
        sportId: sportId,
        message: "Slot libéré avec succès sur VAMOS"
      };
    } else {
      return {
        success: false,
        error: `Échec de la libération VAMOS (status: ${response.status})`,
        slotId: null,
        sportId: sportId
      };
    }

  } catch (error) {

    return {
      success: false,
      error: `Erreur VAMOS: ${error.message}`,
      slotId: null,
      sportId: sportId || null
    };
  }
};

// Supprimer une réservation
export const deleteReservation = async (req, res) => {
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { id } = req.params;
    const { idEmplacement, dateDeReservation, sportId, terrain } = req.query; // ← Ajout de dateDeReservation

    // Récupérer les informations de la réservation avant suppression pour VAMOS
    const [reservationInfo] = await conn.execute(
      'SELECT client, id FROM reservation WHERE id = ?',
      [id]
    );

    if (reservationInfo.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation non trouvée' });
    }

    const reservation = reservationInfo[0];

    // Étape 1: Tenter de libérer le slot VAMOS
    let vamosResult = null;
    if (dateDeReservation && reservation.client) {
      try {

        // Trouver le slot ID correspondant à cette date
        const accessToken = await authenticateVamos();
        const slotsResponse = await axios.get(
          `${VAMOS_CONFIG.baseUrl}/slots/facility/${VAMOS_CONFIG.facilityId}/sport/${sportId}?coachingAcademy=false&fullHistory=false`,
          {
            headers: {
              'X-Client-Id': VAMOS_CONFIG.clientId,
              'Authorization': `Bearer ${accessToken}`
            }
          }
        );



        // Trouver le slot réservé par ce client à cette date
        const targetSlot = slotsResponse.data.find(slot =>
          slot.abbreviation.charAt(VAMOS_CONFIG.terrainCharAt) === terrain.charAt(1) &&
          slot.endTime === dateDeReservation &&
          slot.status === 1 ||
          slot.abbreviation.charAt(VAMOS_CONFIG.terrainCharAtTF) === "T" &&
          slot.endTime === dateDeReservation &&
          slot.status === 1 ||
          slot.abbreviation.charAt(VAMOS_CONFIG.terrainCharAtTF) === "F" &&
          slot.endTime === dateDeReservation &&
          slot.status === 1
        );

        if (targetSlot) {
          vamosResult = await freeVamosSlot(targetSlot.slotId, dateDeReservation, sportId);

        }
      } catch (vamosError) {
        // On continue avec la suppression locale malgré l'erreur VAMOS
      }
    }

    // Étape 2: Supprimer la réservation locale
    // Supprime toutes les entrées de reservation_aderent avec ce reservation_id
    await conn.execute(
      'DELETE FROM reservation_aderent WHERE reservation_id = ?',
      [id]
    );

    // Supprime la réservation principale
    const [result] = await conn.execute(
      'DELETE FROM reservation WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation non trouvée' });
    }

    await conn.commit();

    // Étape 3: Retourner la réponse
    const responseData = {
      message: 'Réservation et relations annulées avec succès',
      id: parseInt(id)
    };

    // Ajouter les informations VAMOS à la réponse
    if (vamosResult) {
      responseData.vamosLiberation = {
        success: vamosResult.success,
        slotId: vamosResult.slotId,
        message: vamosResult.message || vamosResult.error,
        dateDeReservation
      };
    }

    if (idEmplacement) {
      responseData.idEmplacement = idEmplacement;
    }

    res.json(responseData);
  } catch (err) {
    await conn.rollback();
    res.status(500).json({
      message: 'Erreur serveur lors de la suppression',
      error: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  } finally {
    conn.release();
  }
};

// Récupérer toutes les réservations (modifié avec banque)
export const getAllReservation = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        r.id, 
        r.idEmplacement, 
        r.terrain, 
        r.jour, 
        r.creneau, 
        r.client,
        r.telephone,
        r.remarque,
        r.type, 
        r.statut,
        r.avance,
        r.prixTotal,
        r.type_paiement,
        r.numero_compte,
        r.date_dechiance,
        r.nom,
        r.banque,
        r.created_at,
        r.updated_at,
        -- Récupérer l'ID du groupe et de l'école pour les réservations de type 'groupe'
        CASE 
          WHEN r.type = 'groupe' THEN (
            COALESCE(
              -- D'abord essayer via reservation_aderent
              (SELECT MIN(ra.group_id) 
               FROM reservation_aderent ra 
               WHERE ra.reservation_id = r.id),
              -- Sinon chercher par nom de groupe dans la table groups
              (SELECT g.id 
               FROM \`groups\` g 
               WHERE g.nom = r.client 
               LIMIT 1)
            )
          )
          ELSE NULL
        END as group_id,
        
        -- Récupérer l'ID de l'école associée au groupe
        CASE 
          WHEN r.type = 'groupe' THEN (
            COALESCE(
              -- D'abord via reservation_aderent et groups
              (SELECT g.ecole_id 
               FROM \`groups\` g 
               WHERE g.id = (
                 SELECT MIN(ra.group_id) 
                 FROM reservation_aderent ra 
                 WHERE ra.reservation_id = r.id
               )),
              -- Sinon via le nom du groupe
              (SELECT g.ecole_id 
               FROM \`groups\` g 
               WHERE g.nom = r.client 
               LIMIT 1)
            )
          )
          ELSE NULL
        END as ecole_id
        
      FROM reservation r
      ORDER BY r.created_at DESC
    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

export const getLastThreeDaysReservationsByCoach = async (req, res) => {
  try {
    const { idCoach } = req.body;

    // Générer les dates des 3 derniers jours
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    const jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

    const formatDate = (date) => {
      const jourSemaine = jours[date.getDay()];
      const jour = String(date.getDate()).padStart(2, '0');
      const mois = String(date.getMonth() + 1).padStart(2, '0');
      const annee = date.getFullYear();
      return `${jourSemaine} ${jour}/${mois}/${annee}`;
    };

    const todayFormatted = formatDate(today);
    const yesterdayFormatted = formatDate(yesterday);
    const twoDaysAgoFormatted = formatDate(twoDaysAgo);

    const [rows] = await pool.query(`
      SELECT 
        r.id, 
        r.idEmplacement, 
        r.terrain, 
        r.jour, 
        r.creneau, 
        r.client,
        r.telephone,
        r.remarque,
        r.type, 
        r.statut,
        r.avance,
        r.prixTotal,
        r.type_paiement,
        r.numero_compte,
        r.date_dechiance,
        r.nom,
        r.banque,
        r.created_at,
        r.updated_at,
        g.id as group_id,
        g.nom as group_nom,
        g.description as group_description,
        e.id as ecole_id,
        e.nom as ecole_nom,
        em.nom as emplacement_nom
      FROM reservation r
      INNER JOIN emplacements em ON r.idEmplacement = em.id
      INNER JOIN \`groups\` g ON g.nom = r.client
      INNER JOIN ecoles e ON g.ecole_id = e.id
      INNER JOIN group_coach gc ON g.id = gc.group_id
      WHERE gc.coach_id = ?
        AND r.jour IN (?, ?, ?)
      ORDER BY 
        FIELD(r.jour, ?, ?, ?),  -- Garder l'ordre des jours
        r.creneau ASC
    `, [
      idCoach,
      todayFormatted,
      yesterdayFormatted,
      twoDaysAgoFormatted,
      todayFormatted,
      yesterdayFormatted,
      twoDaysAgoFormatted
    ]);

    res.json(rows);
  } catch (err) {
    console.error('Erreur:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
// a

// backend/controllers/reservationController.js

export const getAbonnementsForCoachRecentSessions = async (req, res) => {
  try {
    const { idCoach } = req.body;

    const [rows] = await pool.query(`
      SELECT DISTINCT
        abn.id,
        abn.date_debut,
        abn.date_fin,
        abn.prix_ttc,
        abn.type_paiement,
        abn.avance_paiement,
        abn.adherent_id,
        adh.nom as adherent_nom,
        adh.prenom as adherent_prenom,
        g.nom as nom_groupe,
        g.id as groupe_id,
        e.id as ecole_id,
        e.nom as nom_ecole,
        em.id as emplacement_id,
        em.nom as emplacement_nom,
        em.nombre_terrains,
        em.date_ouverture,
        em.date_fermeture,
        c.id as coach_id,
        c.nom as coach_nom,
        c.prenom as coach_prenom,
        c.hourly_rate
      FROM group_coach gc
      INNER JOIN \`groups\` g ON gc.group_id = g.id
      INNER JOIN group_adherent ga ON g.id = ga.group_id
      INNER JOIN adherents adh ON ga.adherent_id = adh.id
      INNER JOIN coaches c ON gc.coach_id = c.id
      INNER JOIN (
         SELECT adherent_id, id as abnmts_id, groupe_id, cours_id as ecole_id FROM abnmts
         UNION
         SELECT adherent_id, abnmts_id, group_id as groupe_id, ecole_id FROM pack
      ) as abn_link ON adh.id = abn_link.adherent_id AND (abn_link.groupe_id = g.id OR abn_link.ecole_id = g.ecole_id)
      INNER JOIN abnmts abn ON abn_link.abnmts_id = abn.id
      INNER JOIN ecoles e ON g.ecole_id = e.id
      LEFT JOIN group_emplacement ge ON g.id = ge.group_id
      LEFT JOIN emplacements em ON ge.emplacement_id = em.id
      WHERE gc.coach_id = ?
        AND abn.date_fin >= CURRENT_DATE()
      ORDER BY abn.date_debut DESC
    `, [idCoach]);

    const uniqueAbonnements = Array.from(new Map(rows.map(row => [row.id, row])).values());

    const [coachInfo] = await pool.query(`
      SELECT id, hourly_rate
      FROM coaches 
      WHERE id = ?
    `, [idCoach]);

    const coachHourlyRate = coachInfo[0]?.hourly_rate || 0;

    const abonnementsWithSessions = await Promise.all(uniqueAbonnements.map(async (row) => {
      // Récupérer les sessions UNIQUES du groupe pour CE COACH UNIQUEMENT
      // En joignant avec group_coach pour filtrer par coach
      const [sessions] = await pool.query(
        `WITH sessions_avec_date AS (
                SELECT 
                    r.*,
                    STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') as date_reservation
                FROM reservation r
                INNER JOIN group_coach gc ON gc.group_id = ?
                WHERE gc.coach_id = ?
            )
            SELECT DISTINCT
                s.id,
                s.jour,
                s.creneau,
                s.terrain,
                e.nom as emplacement_nom,
                s.date_reservation,
                CASE 
                    WHEN s.creneau LIKE '%-%' THEN
                        TIMESTAMPDIFF(MINUTE, 
                            STR_TO_DATE(SUBSTRING_INDEX(s.creneau, '-', 1), '%Hh%i'), 
                            STR_TO_DATE(SUBSTRING_INDEX(s.creneau, '-', -1), '%Hh%i')
                        )
                    ELSE 60
                END as duree_minutes
            FROM sessions_avec_date s
            INNER JOIN emplacements e ON s.idEmplacement = e.id
            WHERE (s.client LIKE CONCAT('%', ?, '%') OR s.client LIKE CONCAT('%', ?, '%'))
              AND s.date_reservation BETWEEN ? AND ?
            ORDER BY s.date_reservation ASC, s.creneau`,
        [row.groupe_id, idCoach, row.nom_groupe, row.groupe_id, row.date_debut, row.date_fin]
      );

      // Calculer le nombre TOTAL d'heures du coach pour ce groupe
      const totalHeuresGroupe = sessions.reduce((total, session) => {
        return total + (session.duree_minutes / 60);
      }, 0);

      // Récupérer TOUS les paiements pour ce coach sur les adhérents de ce groupe
      const [paiementsExistants] = await pool.query(
        `SELECT COALESCE(SUM(pc.montant), 0) as total_paye 
           FROM payment_coach pc
           INNER JOIN group_adherent ga ON ga.adherent_id = pc.adherent_id
           WHERE pc.coach_id = ? AND ga.group_id = ?`,
        [idCoach, row.groupe_id]
      );

      const totalDejaPaye = parseFloat(paiementsExistants[0]?.total_paye || 0);
      const montantTotalAPayer = coachHourlyRate * totalHeuresGroupe;
      const resteAPayerCoach = montantTotalAPayer - totalDejaPaye;

      // Récupérer les sessions individuelles pour chaque adhérent pour CE COACH UNIQUEMENT
      const [sessionsAdherent] = await pool.query(
        `SELECT DISTINCT
            s.id,
            s.jour,
            s.creneau,
            s.terrain,
            e.nom as emplacement_nom,
            CASE 
                WHEN ra.present = 1 THEN 'Présent'
                WHEN ra.present = 0 THEN 'Absent'
                ELSE 'Pas encore enregistré'
            END as statut_presence,
            ra.present as present_value,
            CASE 
                WHEN s.creneau LIKE '%-%' THEN
                    TIMESTAMPDIFF(MINUTE, 
                        STR_TO_DATE(SUBSTRING_INDEX(s.creneau, '-', 1), '%Hh%i'), 
                        STR_TO_DATE(SUBSTRING_INDEX(s.creneau, '-', -1), '%Hh%i')
                    ) / 60
                ELSE 60 / 60
            END as duree_heures
          FROM reservation s
          INNER JOIN emplacements e ON s.idEmplacement = e.id
          LEFT JOIN emplacements em ON s.idEmplacement = em.id
          LEFT JOIN reservation_aderent ra ON s.id = ra.reservation_id AND ra.aderent_id = ?
          INNER JOIN group_coach gc ON gc.group_id = ?
          WHERE gc.coach_id = ?
            AND (s.client LIKE CONCAT('%', ?, '%') OR s.client LIKE CONCAT('%', ?, '%'))
            AND STR_TO_DATE(SUBSTRING_INDEX(s.jour, ' ', -1), '%d/%m/%Y') BETWEEN ? AND ?
          ORDER BY STR_TO_DATE(SUBSTRING_INDEX(s.jour, ' ', -1), '%d/%m/%Y') ASC, s.creneau`,
        [row.adherent_id, row.groupe_id, idCoach, row.nom_groupe, row.groupe_id, row.date_debut, row.date_fin]
      );

      const sessionsWithEmplacementInfo = sessionsAdherent.map(session => ({
        ...session,
        emplacement_info: {
          id: row.emplacement_id,
          nom: row.emplacement_nom,
          nombre_terrains: row.nombre_terrains,
          duree_seance: null,
          nombre_seances: null,
          date_ouverture: row.date_ouverture,
          date_fermeture: row.date_fermeture
        }
      }));

      // Calculer les stats individuelles de l'adhérent
      const sessionsPresentes = sessionsAdherent.filter(s => s.present_value === 1);
      const nombreSeancesPresentes = sessionsPresentes.length;
      const totalHeuresPresent = sessionsPresentes.reduce((total, session) => {
        return total + (parseFloat(session.duree_heures) || 0);
      }, 0);

      // Calculer le total des heures totales pour l'adhérent
      let totalHeuresTotalAdherent = 0;
      for (const session of sessionsAdherent) {
        totalHeuresTotalAdherent += parseFloat(session.duree_heures) || 0;
      }

      return {
        ...row,
        sessions: sessionsWithEmplacementInfo,
        groupe_id: row.groupe_id,
        stats_groupe: {
          nombre_seances_groupe: sessions.length,
          total_heures_groupe: parseFloat(totalHeuresGroupe.toFixed(2)),
          remuneration_coach: {
            montant_total: parseFloat(montantTotalAPayer.toFixed(2)),
            total_paye: totalDejaPaye,
            reste_a_payer: parseFloat(resteAPayerCoach.toFixed(2)),
            details: `${coachHourlyRate} dt/h × ${totalHeuresGroupe.toFixed(2)} h = ${montantTotalAPayer.toFixed(2)} dt`,
            type: 'horaire',
            taux: coachHourlyRate,
            unite: 'dt/heure'
          }
        },
        stats_adherent: {
          nombre_seances_presentes: nombreSeancesPresentes,
          total_heures_present: parseFloat(totalHeuresPresent.toFixed(2)),
          nombre_seances_total: sessionsAdherent.length,
          total_heures_total: parseFloat(totalHeuresTotalAdherent.toFixed(2))
        }
      };
    }));

    const groupedByGroup = abonnementsWithSessions.reduce((acc, current) => {
      const groupName = current.nom_groupe;
      const groupId = current.groupe_id;

      if (!acc[groupName]) {
        acc[groupName] = {
          id: groupId,
          groupe_id: groupId,
          nom_groupe: groupName,
          nom_ecole: current.nom_ecole,
          ecole_id: current.ecole_id,
          emplacement: {
            id: current.emplacement_id,
            nom: current.emplacement_nom,
            nombre_terrains: current.nombre_terrains,
            duree_seance: null,
            nombre_seances: null,
            date_ouverture: current.date_ouverture,
            date_fermeture: current.date_fermeture
          },
          sessions: current.sessions,
          stats_groupe: current.stats_groupe,
          adherents: []
        };
      }

      const adherentExists = acc[groupName].adherents.some(a => a.id === current.adherent_id);
      if (!adherentExists) {
        acc[groupName].adherents.push({
          id: current.adherent_id,
          nom: current.adherent_nom,
          prenom: current.adherent_prenom,
          image: current.adherent_image,
          abonnement_id: current.id,
          date_debut: current.date_debut,
          date_fin: current.date_fin,
          prix_ttc: current.prix_ttc,
          avance_paiement: current.avance_paiement,
          type_paiement: current.type_paiement,
          sessions: current.sessions,
          stats: current.stats_adherent
        });
      }

      return acc;
    }, {});

    // Calculer le total général pour le coach
    let totalGeneralCoach = 0;
    let totalGeneralPaye = 0;
    let totalGeneralReste = 0;

    Object.values(groupedByGroup).forEach(group => {
      totalGeneralCoach += group.stats_groupe?.remuneration_coach?.montant_total || 0;
      totalGeneralPaye += group.stats_groupe?.remuneration_coach?.total_paye || 0;
      totalGeneralReste += group.stats_groupe?.remuneration_coach?.reste_a_payer || 0;
    });

    const result = Object.values(groupedByGroup).map(group => ({
      ...group,
      id: group.id,
      groupe_id: group.groupe_id
    }));

    const responseData = {
      coach_info: {
        id: idCoach,
        hourly_rate: coachHourlyRate,
        total_a_remuneration: parseFloat(totalGeneralCoach.toFixed(2)),
        total_paye: parseFloat(totalGeneralPaye.toFixed(2)),
        total_reste: parseFloat(totalGeneralReste.toFixed(2))
      },
      groupes: result
    };

    res.json(responseData);
  } catch (err) {
    console.error('Erreur getAbonnementsForCoachRecentSessions:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// Récupérer les réservations par nom (modifié avec banque)
export const getAllReservationsByName = async (req, res) => {
  try {
    const { name } = req.query;

    if (!name || name.length < 2) {
      return res.json([]);
    }

    const searchTerm = `%${name}%`;

    const [rows] = await pool.query(`
      SELECT DISTINCT
        client,
        telephone,
        remarque,
        avance,
        prixTotal,
        type_paiement,
        numero_compte,
        date_dechiance,
        nom,
        banque,
        COUNT(*) as reservation_count
      FROM reservation 
      WHERE (client LIKE ? OR telephone LIKE ?)
        AND type = 'passager'
      GROUP BY client, telephone, remarque, avance, prixTotal, type_paiement, numero_compte, date_dechiance, nom, banque
      ORDER BY 
        CASE 
          WHEN client = ? THEN 0 
          WHEN client LIKE ? THEN 1 
          ELSE 2 
        END,
        reservation_count DESC,
        client ASC
      LIMIT 10
    `, [searchTerm, searchTerm, name, `${name}%`]);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur lors de la recherche des clients' });
  }
};

// Modifier la fonction updateReservationRes pour ne pas modifier l'avance manuellement
export const updateReservationRes = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      client,
      telephone,
      remarque,
      type,
      statut,
      prixTotal,  // On garde prixTotal modifiable
      type_paiement,
      numero_compte,
      date_dechiance,
      nom,
      banque
      // On retire 'avance' des paramètres modifiables
    } = req.body;

    // Récupérer d'abord la réservation existante pour conserver les valeurs si elles ne sont pas fournies
    const [existingReservation] = await pool.query(
      'SELECT prixTotal, type_paiement, numero_compte, date_dechiance, nom, banque, avance FROM reservation WHERE id = ?',
      [id]
    );

    if (existingReservation.length === 0) {
      return res.status(404).json({ message: 'Réservation non trouvée' });
    }

    // Utiliser les nouvelles valeurs si fournies, sinon conserver les anciennes
    // L'avance n'est plus modifiable manuellement, on garde l'ancienne valeur
    const finalPrixTotal = prixTotal !== undefined ? prixTotal : (existingReservation[0]?.prixTotal || 0);
    const finalTypePaiement = type_paiement !== undefined ? type_paiement : (existingReservation[0]?.type_paiement || 'espece');
    const finalNumeroCompte = numero_compte !== undefined ? numero_compte : existingReservation[0]?.numero_compte;
    const finalNom = nom !== undefined ? nom : existingReservation[0]?.nom;
    const finalBanque = banque !== undefined ? banque : existingReservation[0]?.banque;
    // L'avance reste inchangée (calculée automatiquement à partir des versements)
    const finalAvance = existingReservation[0]?.avance || 0;

    // Convertir la date ISO en format MySQL DATE (YYYY-MM-DD)
    let finalDateDechiance = existingReservation[0]?.date_dechiance;
    if (date_dechiance !== undefined) {
      if (date_dechiance === null || date_dechiance === '') {
        finalDateDechiance = null;
      } else {
        const date = new Date(date_dechiance);
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          finalDateDechiance = `${year}-${month}-${day}`;
        }
      }
    }

    const [result] = await pool.execute(
      `UPDATE reservation 
       SET 
         client = ?, 
         telephone = ?,
         remarque = ?,
         type = ?, 
         statut = ?,
         prixTotal = ?,
         type_paiement = ?,
         numero_compte = ?,
         date_dechiance = ?,
         nom = ?,
         banque = ?,
         avance = ?
       WHERE id = ?`,
      [
        client,
        telephone,
        remarque,
        type,
        statut,
        finalPrixTotal,
        finalTypePaiement,
        finalNumeroCompte,
        finalDateDechiance,
        finalNom,
        finalBanque,
        finalAvance,  // Avance gardée inchangée
        id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Réservation non trouvée' });
    }

    // Récupérer la réservation mise à jour
    const [updatedReservation] = await pool.query(
      'SELECT * FROM reservation WHERE id = ?',
      [id]
    );

    res.json(updatedReservation[0]);
  } catch (err) {

    if (err.code === 'ER_TRUNCATED_WRONG_VALUE') {
      return res.status(400).json({ message: 'Format de date incorrect' });
    }

    res.status(500).json({ message: 'Erreur serveur lors de la mise à jour de la réservation' });
  }
};

// Récupérer les réservations par emplacement (nouveau)
export const getReservationsByEmplacement = async (req, res) => {
  try {
    const { idEmplacement } = req.query;

    const [rows] = await pool.query(`
      SELECT 
        id,
        idEmplacement,
        terrain,
        jour,
        creneau,
        client,
        telephone,
        remarque,
        type,
        statut,
        avance,
        prixTotal
      FROM reservation
      WHERE idEmplacement = ?
      ORDER BY jour, creneau
    `, [idEmplacement]);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};



// Modifier un versement existant
export const updateVersement = async (req, res) => {
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { id } = req.params;
    const {
      montant_verse,
      type_paiement_verse,
      banque,
      numero_compte,
      details_versement
    } = req.body;

    // Validation des données requises
    if (!montant_verse || montant_verse <= 0) {
      await conn.rollback();
      return res.status(400).json({
        message: 'Le montant_verse (positif) est requis'
      });
    }

    // Vérifier que le versement existe
    const [versement] = await conn.query(
      'SELECT * FROM historique_versements_pass WHERE id = ?',
      [id]
    );

    if (versement.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Versement non trouvé' });
    }

    const reservation_id = versement[0].reservation_id;
    const nouveauMontantVerse = parseFloat(montant_verse);

    // Vérifier que la réservation existe
    const [reservation] = await conn.query(
      'SELECT prixTotal FROM reservation WHERE id = ?',
      [reservation_id]
    );

    if (reservation.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation non trouvée' });
    }

    const prixTotal = parseFloat(reservation[0].prixTotal);

    // Vérifier que le montant ne dépasse pas le prix total
    if (nouveauMontantVerse > prixTotal) {
      await conn.rollback();
      return res.status(400).json({
        message: `Le montant du versement (${nouveauMontantVerse} DT) ne peut pas dépasser le prix total (${prixTotal} DT)`
      });
    }

    // Mettre à jour le versement
    const [result] = await conn.execute(
      `UPDATE historique_versements_pass 
       SET 
         montant_verse = ?,
         type_paiement_verse = ?,
         banque = ?,
         numero_compte = ?,
         details_versement = ?
       WHERE id = ?`,
      [
        nouveauMontantVerse,
        type_paiement_verse || 'espece',
        banque || null,
        numero_compte || null,
        details_versement || null,
        id
      ]
    );

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Versement non trouvé' });
    }

    // Recalculer la nouvelle avance totale
    const [versements] = await conn.query(
      'SELECT SUM(montant_verse) as total_verse FROM historique_versements_pass WHERE reservation_id = ?',
      [reservation_id]
    );

    const nouvelleAvance = parseFloat(versements[0].total_verse) || 0;

    // Mettre à jour l'avance dans la réservation
    await conn.execute(
      'UPDATE reservation SET avance = ? WHERE id = ?',
      [nouvelleAvance, reservation_id]
    );

    await conn.commit();

    // Récupérer le versement mis à jour
    const [versementMisAJour] = await conn.query(
      'SELECT * FROM historique_versements_pass WHERE id = ?',
      [id]
    );

    res.status(200).json({
      message: 'Versement modifié avec succès',
      versement: versementMisAJour[0],
      nouvelle_avance: nouvelleAvance
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({
      message: 'Erreur serveur lors de la modification du versement',
      error: err.message
    });
  } finally {
    conn.release();
  }
};

// Supprimer un versement
export const deleteVersement = async (req, res) => {
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { id } = req.params;

    // Vérifier que le versement existe et récupérer reservation_id
    const [versement] = await conn.query(
      'SELECT reservation_id FROM historique_versements_pass WHERE id = ?',
      [id]
    );

    if (versement.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Versement non trouvé' });
    }

    const reservation_id = versement[0].reservation_id;

    // Supprimer le versement
    const [result] = await conn.execute(
      'DELETE FROM historique_versements_pass WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Versement non trouvé' });
    }

    // Recalculer la nouvelle avance totale
    const [versements] = await conn.query(
      'SELECT SUM(montant_verse) as total_verse FROM historique_versements_pass WHERE reservation_id = ?',
      [reservation_id]
    );

    const nouvelleAvance = parseFloat(versements[0].total_verse) || 0;

    // Mettre à jour l'avance dans la réservation
    await conn.execute(
      'UPDATE reservation SET avance = ? WHERE id = ?',
      [nouvelleAvance, reservation_id]
    );

    await conn.commit();

    res.status(200).json({
      message: 'Versement supprimé avec succès',
      reservation_id: reservation_id,
      nouvelle_avance: nouvelleAvance
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({
      message: 'Erreur serveur lors de la suppression du versement',
      error: err.message
    });
  } finally {
    conn.release();
  }
};

// Supprimer un emplacement (inchangé)
export const deleteEmplacement = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await deleteEmplacementModel(id);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Emplacement non trouvé' });
    }

    res.json({
      message: 'Emplacement et ses réservations associées supprimés avec succès',
      reservationsDeleted: result.reservationsDeleted
    });
  } catch (error) {
    res.status(500).json({
      error: 'Erreur lors de la suppression de l\'emplacement et de ses réservations',
      details: error.message
    });
  }
};

// Créer un nouveau versement
export const createVersement = async (req, res) => {
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const {
      reservation_id,
      montant_verse,
      type_paiement_verse,
      banque,
      numero_compte,
      details_versement
    } = req.body;

    // Validation des données requises
    if (!reservation_id || !montant_verse || montant_verse <= 0) {
      await conn.rollback();
      return res.status(400).json({
        message: 'Les champs reservation_id et montant_verse (positif) sont requis'
      });
    }

    // Vérifier que la réservation existe
    const [reservation] = await conn.query(
      'SELECT id, prixTotal, avance FROM reservation WHERE id = ?',
      [reservation_id]
    );

    if (reservation.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation non trouvée' });
    }

    const currentReservation = reservation[0];
    const nouveauMontantVerse = parseFloat(montant_verse);

    // Vérifier que le montant ne dépasse pas le prix total
    if (nouveauMontantVerse > currentReservation.prixTotal) {
      await conn.rollback();
      return res.status(400).json({
        message: `Le montant du versement (${nouveauMontantVerse} DT) ne peut pas dépasser le prix total (${currentReservation.prixTotal} DT)`
      });
    }

    // Insérer le nouveau versement
    const [result] = await conn.execute(
      `INSERT INTO historique_versements_pass 
      (reservation_id, montant_verse, type_paiement_verse, banque, numero_compte, details_versement) 
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        reservation_id,
        nouveauMontantVerse,
        type_paiement_verse || 'espece',
        banque || null,
        numero_compte || null,
        details_versement || null
      ]
    );

    // Calculer la nouvelle avance totale
    const [versements] = await conn.query(
      'SELECT SUM(montant_verse) as total_verse FROM historique_versements_pass WHERE reservation_id = ?',
      [reservation_id]
    );

    const nouvelleAvance = parseFloat(versements[0].total_verse) || 0;

    // Mettre à jour l'avance dans la réservation
    await conn.execute(
      'UPDATE reservation SET avance = ? WHERE id = ?',
      [nouvelleAvance, reservation_id]
    );

    await conn.commit();

    // Récupérer le versement créé
    const [nouveauVersement] = await conn.query(
      'SELECT * FROM historique_versements_pass WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      message: 'Versement ajouté avec succès',
      versement: nouveauVersement[0],
      nouvelle_avance: nouvelleAvance
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({
      message: 'Erreur serveur lors de la création du versement',
      error: err.message
    });
  } finally {
    conn.release();
  }
};

// Récupérer les versements d'une réservation
export const getVersementsByReservation = async (req, res) => {
  try {
    const { reservation_id } = req.params;

    const [versements] = await pool.query(
      `SELECT 
        id,
        reservation_id,
        montant_verse,
        date_versement,
        type_paiement_verse,
        banque,
        numero_compte,
        details_versement
      FROM historique_versements_pass 
      WHERE reservation_id = ?
      ORDER BY date_versement DESC`,
      [reservation_id]
    );

    res.json(versements);
  } catch (err) {
    res.status(500).json({
      message: 'Erreur serveur lors de la récupération des versements',
      error: err.message
    });
  }
};

// Mettre à jour l'avance d'une réservation à partir des versements
export const updateAvanceFromVersements = async (req, res) => {
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { id } = req.params;

    // Vérifier que la réservation existe
    const [reservation] = await conn.query(
      'SELECT id FROM reservation WHERE id = ?',
      [id]
    );

    if (reservation.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation non trouvée' });
    }

    // Calculer la somme totale des versements
    const [versements] = await conn.query(
      'SELECT SUM(montant_verse) as total_verse FROM historique_versements_pass WHERE reservation_id = ?',
      [id]
    );

    const totalAvance = parseFloat(versements[0].total_verse) || 0;

    // Mettre à jour l'avance dans la réservation
    await conn.execute(
      'UPDATE reservation SET avance = ? WHERE id = ?',
      [totalAvance, id]
    );

    await conn.commit();

    res.status(200).json({
      message: 'Avance mise à jour avec succès',
      reservation_id: id,
      nouvelle_avance: totalAvance
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({
      message: 'Erreur serveur lors de la mise à jour de l\'avance',
      error: err.message
    });
  } finally {
    conn.release();
  }
};



// Ajouter un adhérent à une réservation (inchangé)
// export const addAdherentToReservation = async (req, res) => {
//   const conn = await pool.getConnection();
//   await conn.beginTransaction();

//   try {
//     const { reservationId, adherentId , groupId, courId } = req.params;
//     const { present = false } = req.body;

//     const [[reservation], [adherent], [existingRelation]] = await Promise.all([
//       conn.query('SELECT id FROM reservation WHERE id = ?', [reservationId]),
//       conn.query('SELECT id FROM adherents WHERE id = ?', [adherentId]),
//       conn.query('SELECT id FROM ecoles WHERE id = ?', [groupId]),
//       conn.query('SELECT id FROM cours WHERE id = ?', [courId]),
//       conn.query(
//         'SELECT * FROM reservation_aderent WHERE reservation_id = ? AND aderent_id = ?',
//         [reservationId, adherentId]
//       )
//     ]);

//     if (!reservation.length) {
//       await conn.rollback();
//       return res.status(404).json({ message: 'Réservation non trouvée' });
//     }

//     if (!adherent.length) {
//       await conn.rollback();
//       return res.status(404).json({ message: 'Adhérent non trouvé' });
//     }

//     if (!groupId.length) {
//       await conn.rollback();
//       return res.status(404).json({ message: 'Groupe non trouvé' });
//     }

//     if (!courId.length) {
//       await conn.rollback();
//       return res.status(404).json({ message: 'Cour non trouvé' });
//     }

//     if (existingRelation.length) {
//       await conn.execute(
//         'UPDATE reservation_aderent SET present = ? WHERE reservation_id = ? AND aderent_id = ? AND group_id = ? AND cour_id = ?',
//         [present, reservationId, adherentId, groupId, courId]
//       );
//     } else {
//       await conn.execute(
//         'INSERT INTO reservation_aderent (reservation_id, aderent_id, group_id, cour_id, present) VALUES (?, ?, ?, ?, ?)',
//         [reservationId, adherentId, groupId, courId, present]
//       );
//     }

//     await conn.commit();

//     res.status(existingRelation.length ? 200 : 201).json({ 
//       message: existingRelation.length 
//         ? 'Présence mise à jour' 
//         : 'Adhérent ajouté à la réservation',
//       reservationId,
//       adherentId,
//       present
//     });
//   } catch (err) {
//     await conn.rollback();
//     console.error(err);
//     res.status(500).json({ 
//       message: 'Erreur serveur',
//       error: err.message,
//       code: err.code
//     });
//   } finally {
//     conn.release();
//   }
// };

export const updateAdherentPresence = async (req, res) => {
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { reservationId, adherentId, groupId, courId } = req.params;
    const { present = false } = req.body;

    // Vérifier l'existence des entités
    const [[reservation], [adherent], [cour], [group], [existingRelation]] = await Promise.all([
      conn.query('SELECT id FROM reservation WHERE id = ?', [reservationId]),
      conn.query('SELECT id FROM adherents WHERE id = ?', [adherentId]),
      conn.query('SELECT id FROM ecoles WHERE id = ?', [courId]),
      conn.query('SELECT id FROM `groups` WHERE id = ?', [groupId]),
      conn.query(
        'SELECT * FROM reservation_aderent WHERE reservation_id = ? AND aderent_id = ? AND group_id = ? AND cour_id = ?',
        [reservationId, adherentId, groupId, courId]
      )
    ]);

    // Validations
    if (!reservation.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation non trouvée' });
    }

    if (!adherent.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Adhérent non trouvé' });
    }

    if (!group.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Groupe non trouvé' });
    }

    if (!cour.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Cours non trouvé' });
    }

    let result;
    let message;
    let statusCode;

    if (existingRelation.length) {
      // Mise à jour si la relation existe déjà (PUT)
      result = await conn.execute(
        'UPDATE reservation_aderent SET present = ? WHERE reservation_id = ? AND aderent_id = ? AND group_id = ? AND cour_id = ?',
        [present, reservationId, adherentId, groupId, courId]
      );
      message = 'Présence mise à jour avec succès';
      statusCode = 200;
    } else {
      // Création d'une nouvelle relation si elle n'existe pas (POST)
      result = await conn.execute(
        'INSERT INTO reservation_aderent (reservation_id, aderent_id, group_id, cour_id, present, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [reservationId, adherentId, groupId, courId, present]
      );
      message = 'Adhérent ajouté à la réservation avec succès';
      statusCode = 201;
    }

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Aucune ligne affectée lors de l\'opération' });
    }

    await conn.commit();

    // Vérifier si toutes les séances sont consommées pour expirer l'abonnement
    if (present) {
      try {
        // Trouver les abonnements de l'adhérent dans ce groupe/cours via la table pack
        const [abonnements] = await pool.query(
          `SELECT ab.id, ab.date_debut, ab.date_fin, pc.nombre_seances
           FROM pack p
           JOIN abnmts ab ON p.abnmts_id = ab.id
           LEFT JOIN pack_categorie pc ON ab.pack_categorie_id = pc.id
           WHERE p.adherent_id = ?
             AND p.group_id = ?
             AND p.ecole_id = ?
             AND ab.date_fin >= CURDATE()
             AND pc.nombre_seances > 0
           ORDER BY ab.date_debut ASC`,
          [adherentId, groupId, courId]
        );

        for (const abon of abonnements) {
          // Compter les séances consommées pour cet abonnement
          const [countResult] = await pool.query(
            `SELECT COUNT(*) as seances_consommees
             FROM reservation_aderent ra
             JOIN reservation r ON ra.reservation_id = r.id
             WHERE ra.aderent_id = ?
               AND ra.group_id = ?
               AND ra.present = 1
               AND STR_TO_DATE(SUBSTRING_INDEX(r.jour, ' ', -1), '%d/%m/%Y') BETWEEN ? AND ?`,
            [adherentId, groupId, abon.date_debut, abon.date_fin]
          );

          const seancesConsommees = countResult[0].seances_consommees;

          // Si toutes les séances sont consommées, mettre date_fin à hier
          if (seancesConsommees >= abon.nombre_seances) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toISOString().split('T')[0];

            await pool.execute(
              'UPDATE abnmts SET date_fin = ? WHERE id = ?',
              [yesterdayStr, abon.id]
            );
            console.log(`✓ Abonnement ${abon.id} expiré (séances: ${seancesConsommees}/${abon.nombre_seances}), date_fin mise à ${yesterdayStr}`);
          }
        }
      } catch (checkErr) {
        console.error('Erreur lors de la vérification des séances:', checkErr);
        // Ne pas bloquer la réponse en cas d'erreur
      }
    }

    res.status(statusCode).json({
      message,
      reservationId,
      adherentId,
      groupId,
      courId,
      present,
      affectedRows: result.affectedRows,
      operation: existingRelation.length ? 'UPDATE' : 'CREATE'
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({
      message: 'Erreur serveur lors de l\'opération',
      error: err.message,
      code: err.code
    });
  } finally {
    conn.release();
  }
};

// Récupérer les adhérents d'une réservation (inchangé)
export const getReservationAdherents = async (req, res) => {
  try {
    const { reservationId } = req.params;

    const [results] = await pool.query(
      `SELECT 
        a.id, 
        a.nom, 
        a.prenom, 
        a.email, 
        a.role, 
        a.phone,
        a.image,
        a.favorie,
        MAX(ra.present) as present,
        MAX(ab.id) as abonnement_id,
        MAX(ab.date_debut) as date_debut,
        MAX(ab.date_fin) as date_fin,
        MAX(ab.prix_ttc) as prix_abonnement,
        CASE 
          WHEN MAX(ab.id) IS NULL THEN 'sans_abonnement'
          WHEN MAX(ab.prix_ttc) <= COALESCE(MAX(hv.total_verse), 0) THEN 'paye'
          WHEN COALESCE(MAX(hv.total_verse), 0) > 0 THEN 'partiel'
          ELSE 'impaye'
        END as statut_paiement_abonnement,
        COALESCE(MAX(hv.total_verse), 0) as montant_verse,
        (MAX(ab.prix_ttc) - COALESCE(MAX(hv.total_verse), 0)) as montant_restant,
        COALESCE(ROUND((COALESCE(MAX(hv.total_verse), 0) / NULLIF(MAX(ab.prix_ttc), 0)) * 100, 0), 0) as pourcentage_paye
      FROM adherents a
      INNER JOIN reservation_aderent ra ON a.id = ra.aderent_id
      LEFT JOIN pack p ON p.adherent_id = a.id 
        AND p.group_id = ra.group_id 
        AND p.ecole_id = ra.cour_id
      LEFT JOIN abnmts ab ON p.abnmts_id = ab.id 
        AND p.date_pack BETWEEN ab.date_debut AND ab.date_fin
      LEFT JOIN (
        SELECT abnmt_id, SUM(montant_verse) as total_verse
        FROM historique_versements
        GROUP BY abnmt_id
      ) hv ON ab.id = hv.abnmt_id
      WHERE ra.reservation_id = ?
      GROUP BY a.id, a.nom, a.prenom, a.email, a.role, a.phone, a.image`,
      [reservationId]
    );

    res.json(results);
  } catch (err) {
    console.error('Erreur:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

export const updateCoachPresence = async (req, res) => {
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { reservationId, coachesId, groupId, courId } = req.params;
    const { present = false } = req.body;
    // console.log("ttttgroupId" , groupId)
    // console.log("ttttcourId" , courId)

    // Vérifier l'existence des entités
    const [[reservation], [coach], [cour], [group], [existingRelation]] = await Promise.all([
      conn.query('SELECT id FROM reservation WHERE id = ?', [reservationId]),
      conn.query('SELECT id FROM coaches WHERE id = ?', [coachesId]),
      conn.query('SELECT id FROM ecoles WHERE id = ?', [courId]),
      conn.query('SELECT id FROM `groups` WHERE id = ?', [groupId]),
      conn.query(
        'SELECT * FROM reservation_coach WHERE reservation_id = ? AND coach_id = ? AND group_id = ? AND cour_id = ?',
        [reservationId, coachesId, groupId, courId]
      )
    ]);

    // Validations
    if (!reservation.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation non trouvée' });
    }

    if (!coach.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Coach non trouvé' });
    }

    if (!group.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Groupe non trouvé' });
    }

    if (!cour.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Cours non trouvé' });
    }

    let result;
    let message;
    let statusCode;

    if (existingRelation.length) {
      // Mise à jour si la relation existe déjà (PUT)
      result = await conn.execute(
        'UPDATE reservation_coach SET present = ? WHERE reservation_id = ? AND coach_id = ? AND group_id = ? AND cour_id = ?',
        [present, reservationId, coachesId, groupId, courId]
      );
      message = 'Présence coach mise à jour avec succès';
      statusCode = 200;
    } else {
      // Création d'une nouvelle relation si elle n'existe pas
      result = await conn.execute(
        'INSERT INTO reservation_coach (reservation_id, coach_id, group_id, cour_id, present, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [reservationId, coachesId, groupId, courId, present]
      );
      message = 'Coach ajouté à la réservation avec succès';
      statusCode = 201;
    }

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Aucune ligne affectée lors de l\'opération' });
    }

    await conn.commit();

    res.status(statusCode).json({
      message,
      reservationId,
      coachId: coachesId,
      groupId,
      courId,
      present,
      affectedRows: result.affectedRows,
      operation: existingRelation.length ? 'UPDATE' : 'CREATE'
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({
      message: 'Erreur serveur lors de l\'opération',
      error: err.message,
      code: err.code
    });
  } finally {
    conn.release();
  }
};

// Récupérer les coachs d'une réservation
export const getReservationCoaches = async (req, res) => {
  try {
    const { reservationId } = req.params;

    const [results] = await pool.query(
      `SELECT 
        c.id, 
        c.nom, 
        c.prenom, 
        c.email, 
        c.phone,
        c.salary_type,
        c.hourly_rate,
        c.commission_rate,
        rc.present,
        rc.group_id,
        rc.cour_id
       FROM coaches c
       JOIN reservation_coach rc ON c.id = rc.coach_id
       WHERE rc.reservation_id = ?`,
      [reservationId]
    );

    res.json(results);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// Version avec filtres groupe et cours
export const getReservationCoachesByGroupAndCour = async (req, res) => {
  try {
    const { reservationId, groupId, courId } = req.params;

    const [results] = await pool.query(
      `SELECT 
        c.id, 
        c.nom, 
        c.prenom, 
        c.email, 
        c.phone,
        c.salary_type,
        c.hourly_rate,
        c.commission_rate,
        rc.present,
        rc.group_id,
        rc.cour_id,
        rc.created_at as presence_created_at
       FROM coaches c
       JOIN reservation_coach rc ON c.id = rc.coach_id
       WHERE rc.reservation_id = ? 
         AND rc.group_id = ? 
         AND rc.cour_id = ?`,
      [reservationId, groupId, courId]
    );

    res.json(results);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// Modifier la présence d'un adhérent dans une réservation (inchangé)
// export const updateAdherentPresence = async (req, res) => {
//   try {
//     const { reservationId, adherentId } = req.params;
//     const { present } = req.body;

//     if (typeof present !== 'boolean') {
//       return res.status(400).json({ message: 'Le champ present doit être un booléen' });
//     }

//     const [existingRelation] = await pool.query(
//       'SELECT * FROM reservation_aderent WHERE reservation_id = ? AND aderent_id = ?',
//       [reservationId, adherentId]
//     );

//     if (existingRelation.length === 0) {
//       return res.status(404).json({ message: 'Relation réservation-adhérent non trouvée' });
//     }

//     await pool.execute(
//       'UPDATE reservation_aderent SET present = ? WHERE reservation_id = ? AND aderent_id = ?',
//       [present, reservationId, adherentId]
//     );

//     res.json({ 
//       message: 'Présence mise à jour avec succès',
//       reservationId,
//       adherentId,
//       present
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: 'Erreur serveur' });
//   }
// };

// Récupérer les statistiques de présence pour un groupe (inchangé)
export const getGroupPresenceStats = async (req, res) => {
  try {
    const { groupId, courId } = req.params;
    const [results] = await pool.query(`
      SELECT 
        DATE(r.jour) as date,
        COUNT(ra.aderent_id) as presenceCount,
        r.jour as fullDate,
        r.jour as jour,
        r.creneau as creneau,
        CONCAT(r.jour, ' ', r.creneau) as jour_creneau
      FROM reservation r
      JOIN reservation_aderent ra ON r.id = ra.reservation_id
      JOIN group_adherent ga ON ra.aderent_id = ga.adherent_id
      WHERE ga.group_id = ? AND ra.present = 1
      GROUP BY DATE(r.jour), r.jour, r.creneau
      ORDER BY r.jour ASC
    `, [groupId, courId]);


    const formattedResults = results.map(item => ({
      date: new Date(item.fullDate).toLocaleDateString('fr-FR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
      }),
      presenceCount: item.presenceCount,
      jour: item.jour,
      creneau: item.creneau,
      label: `${item.jour} ${item.creneau}`
    }));

    res.json(formattedResults);
  } catch (err) {
    res.status(500).json({
      message: 'Erreur serveur',
      error: err.message
    });
  }
};
