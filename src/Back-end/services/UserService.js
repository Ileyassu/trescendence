const db = require ("../db/db_config");
const hash = require ("../utils/hash")

function getAllUsers () {
	return db.prepare ("SELECT id, username FROM users").all ();
}

function getUserById (id) {
	return db.prepare("SELECT id, username FROM users WHERE id = ?").get(id);
}

// Create a user; expects raw password hash (caller should hash beforehand if needed)
// Throws an object { code: 'USER_EXISTS' } if username is taken
function creatUser (userName, password) {
	try {
		const passwordHash = hash.hashPassword (password);
		console.log (`${password} -> ${passwordHash}`);
		const stmt = db.prepare ("INSERT INTO users (username, password_hash) VALUES (?, ?)");
		const info = stmt.run (userName, passwordHash);
		return getUserById (info.lastInsertRowid);
	} catch (err) {
		if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
			throw { code: 'USER_EXISTS', message: 'Username already taken' };
		}
		throw err;
	}
}

module.exports = { getAllUsers, getUserById, creatUser };
