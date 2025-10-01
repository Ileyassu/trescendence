const DataBase = require ("better-sqlite3");
const fs = require ("fs");
const path = require ("path");

const db = new DataBase (path.join (__dirname, "app.db"));

const schema = fs.readFileSync (path.join (__dirname, "schema.sql"), "utf-8");
db.exec (schema);

module.exports = db;
