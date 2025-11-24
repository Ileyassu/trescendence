const DataBase = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

// Database will be stored in /db/app.db (mounted volume from docker-compose)
const db = new DataBase("/db/app.db");

const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
db.exec(schema);

module.exports = db;
