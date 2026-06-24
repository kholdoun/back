import pool from "../config/db.js";

const defaultModules = [
  { nom: "reservation", label: "Réservation", actif: true },
  { nom: "abonnement", label: "Abonnement", actif: true },
  { nom: "prospect", label: "Prospect", actif: true },
  { nom: "calendrier", label: "Calendrier", actif: true },
  { nom: "sms", label: "SMS", actif: true },
];

const initTable = async () => {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS modules (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(50) UNIQUE NOT NULL,
      label VARCHAR(100) NOT NULL,
      actif BOOLEAN DEFAULT TRUE
    )
  `);
  for (const m of defaultModules) {
    await pool.execute(
      "INSERT IGNORE INTO modules (nom, label, actif) VALUES (?, ?, ?)",
      [m.nom, m.label, m.actif]
    );
  }
};

export const getModules = async () => {
  await initTable();
  const [rows] = await pool.execute("SELECT * FROM modules ORDER BY id");
  return rows;
};

export const updateModule = async (nom, actif) => {
  const [result] = await pool.execute(
    "UPDATE modules SET actif = ? WHERE nom = ?",
    [actif, nom]
  );
  if (result.affectedRows === 0) {
    await pool.execute(
      "INSERT INTO modules (nom, label, actif) VALUES (?, ?, ?)",
      [nom, nom, actif]
    );
  }
  return { nom, actif };
};
