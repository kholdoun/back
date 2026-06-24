import pool from "../config/db.js";
import bcrypt from "bcryptjs";

async function main() {
  try {
    const newPassword = "password123";
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(newPassword, salt);
    
    // Get original hash
    const [original] = await pool.query("SELECT password FROM users WHERE email = 'contact@vamossport.net'");
    console.log("Original Hash:", original[0].password);
    
    // Update password
    await pool.query("UPDATE users SET password = ? WHERE email = 'contact@vamossport.net'", [hash]);
    console.log("Password updated successfully to 'password123'");
    process.exit(0);
  } catch (error) {
    console.error("Error updating password:", error);
    process.exit(1);
  }
}

main();
