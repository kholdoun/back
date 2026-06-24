import pool from "../config/db.js";

async function main() {
  try {
    const originalHash = "$2b$10$jou66ovQq01PuCEQ.tU1UOt2vXnErFGpJLtjEBaewQsPsKV0dm99a";
    await pool.query("UPDATE users SET password = ? WHERE email = 'contact@vamossport.net'", [originalHash]);
    console.log("Password restored successfully to original hash");
    process.exit(0);
  } catch (error) {
    console.error("Error restoring password:", error);
    process.exit(1);
  }
}

main();
