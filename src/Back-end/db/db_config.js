const DataBase = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

// Database will be stored in /db/app.db (mounted volume from docker-compose)
const db = new DataBase("/db/app.db");

const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
db.exec(schema);

// Migration: Add game statistics columns if they don't exist
try {
  // Check if columns exist by trying to select them
  db.prepare("SELECT pong_matches_played FROM users LIMIT 1").get();
} catch (error) {
  // Columns don't exist, add them
  console.log("Adding game statistics columns to users table...");
  db.exec(`
    ALTER TABLE users ADD COLUMN pong_matches_played INTEGER DEFAULT 0;
    ALTER TABLE users ADD COLUMN pong_matches_won INTEGER DEFAULT 0;
    ALTER TABLE users ADD COLUMN scores_count INTEGER DEFAULT 0;
    ALTER TABLE users ADD COLUMN checkers_matches_played INTEGER DEFAULT 0;
    ALTER TABLE users ADD COLUMN checkers_matches_won INTEGER DEFAULT 0;
  `);
  console.log("Game statistics columns added successfully.");
}

// Migration: Add tournament_wins column if it doesn't exist
try {
  db.prepare("SELECT tournament_wins FROM users LIMIT 1").get();
} catch (error) {
  console.log("Adding tournament_wins column to users table...");
  db.exec(`ALTER TABLE users ADD COLUMN tournament_wins INTEGER DEFAULT 0;`);
  console.log("Tournament wins column added successfully.");
}

// Migration: Add oauth_user column if it doesn't exist
try {
  db.prepare("SELECT oauth_user FROM users LIMIT 1").get();
} catch (error) {
  console.log("Adding oauth_user column to users table...");
  db.exec(`ALTER TABLE users ADD COLUMN oauth_user BOOLEAN DEFAULT 0;`);
  console.log("OAuth user column added successfully.");
}

module.exports = db;
