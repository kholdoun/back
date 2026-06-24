import pool from "../config/db.js";

async function main() {
  try {
    const idAdherent = 756;
    const [rows] = await pool.query(`
      SELECT 
        a.id,
        a.prix_ttc,
        a.avance_paiement,
        (a.prix_ttc - COALESCE(a.avance_paiement, 0)) as reste_a_payer,
        COALESCE((
          SELECT CONCAT(
            '[',
            GROUP_CONCAT(
              CONCAT(
                '{"id":', hv.id,
                ',"montant":', hv.montant_verse,
                ',"type_paiement":"', COALESCE(hv.type_paiement_verse, 'N/A'),
                '","date_versement":"', DATE_FORMAT(hv.date_versement, '%d/%m/%Y'),
                '"}'
              )
            ),
            ']'
          )
          FROM historique_versements hv
          WHERE hv.abnmt_id = a.id
        ), '[]') as details_versements
      FROM abnmts a
      WHERE a.adherent_id = ?
      ORDER BY a.created_at DESC
    `, [idAdherent]);

    console.log("=== RESULTS ===");
    console.log(JSON.stringify(rows, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

main();
