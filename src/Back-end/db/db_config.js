const DataBase = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const db = new DataBase("/db/app.db");

const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
db.exec(schema);

try {
  
  db.prepare("SELECT pong_matches_played FROM users LIMIT 1").get();
} catch (error) {
  
  console.log("Adding game statistics columns to users table...");
  db.exec(`
    ALTER TABLE users ADD COLUMN pong_matches_played INTEGER DEFAULT 0;
    ALTER TABLE users ADD COLUMN pong_matches_won INTEGER DEFAULT 0;
    ALTER TABLE users ADD COLUMN scores_count INTEGER DEFAULT 0;
  `);
  console.log("Game statistics columns added successfully.");
}

try {
  db.prepare("SELECT tournament_wins FROM users LIMIT 1").get();
} catch (error) {
  console.log("Adding tournament_wins column to users table...");
  db.exec(`ALTER TABLE users ADD COLUMN tournament_wins INTEGER DEFAULT 0;`);
  console.log("Tournament wins column added successfully.");
}

try {
  db.prepare("SELECT oauth_user FROM users LIMIT 1").get();
} catch (error) {
  db.exec(`ALTER TABLE users ADD COLUMN oauth_user BOOLEAN DEFAULT 0;`);
}

module.exports = db;
