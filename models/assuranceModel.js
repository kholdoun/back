import pool from "../config/db.js";

class Assurance {
    static async create(adherent_id, montant, date_debut, date_expiration, date_encasement, remarque, type_paiement_verse, banque, numero_compte, details_paiement) {
        const [result] = await pool.query(
            `INSERT INTO assurances (adherent_id, montant, date_debut, date_expiration, date_encasement, remarque, type_paiement_verse, banque, numero_compte, details_paiement) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [adherent_id, montant, date_debut, date_expiration, date_encasement, remarque, type_paiement_verse, banque, numero_compte, details_paiement]
        );
        return result.insertId;
    }

    static async getByAdherentId(adherent_id) {
        const [rows] = await pool.query(
            `SELECT * FROM assurances WHERE adherent_id = ? ORDER BY date_debut DESC`,
            [adherent_id]
        );
        return rows;
    }

    static async delete(id) {
        const [result] = await pool.query(`DELETE FROM assurances WHERE id = ?`, [id]);
        return result.affectedRows;
    }

    static async update(id, fields) {
        const keys = Object.keys(fields);
        if (keys.length === 0) return 0;
        
        const setClause = keys.map(k => `\`${k}\` = ?`).join(', ');
        const values = Object.values(fields);
        
        const [result] = await pool.query(
            `UPDATE assurances SET ${setClause} WHERE id = ?`,
            [...values, id]
        );
        return result.affectedRows;
    }
}

export default Assurance;
