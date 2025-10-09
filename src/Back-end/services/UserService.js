const db = require ("../db/db_config");
const hash = require ("../utils/hash");
const path = require ("path");
const fs = require ("fs");

function getAllUsers () {
	return db.prepare ("SELECT id, username, image_url FROM users").all ();
}

function getUserById (id) {
	return db.prepare("SELECT id, username, image_url FROM users WHERE id = ?").get(id);
}

// Create a user; expects raw password hash (caller should hash beforehand if needed)
// Throws an object { code: 'USER_EXISTS' } if username is taken
function createUser (userName, password) {
	try {
		if (!fs.existsSync(path.join(__dirname, "../../../uploads/"))) {
			fs.mkdirSync(path.join(__dirname, "../../../uploads/"));
		}
		const defaultImageUrl = path.join(__dirname, "../../../uploads/default_profile.png");
		const passwordHash = hash.hashPassword (password);
		const stmt = db.prepare ("INSERT INTO users (username, password_hash, image_url) VALUES (?, ?, ?)");
		const info = stmt.run (userName, passwordHash, defaultImageUrl);

		return getUserById (info.lastInsertRowid);
	}
	catch (err) {
		if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
			throw { code: 'USER_EXISTS', message: 'Username already taken' };
		}
		throw err;
	}
}

function deleteUser (id, password) {
	const user = db.prepare ("SELECT * FROM users WHERE id = ?").get (id);
	if (!user) {
		throw { code: 'NO_USER', message: 'No such user' };
	}
	if (!hash.comparePassword (password, user.password_hash)) {
		throw { code: 'WRONG_PASSWORD', message: 'Incorrect password' };
	}
	db.prepare ("DELETE FROM users WHERE id = ?").run (id);
	return { code: 'NO_CONTENT', message: 'User deleted successfully' };
}

function loginUser (username, password, fastify){
	const user = db.prepare ("SELECT * FROM users WHERE username = ?").get (username);
	if (!user) {
		throw { code: 'NO_USER', message: 'No such user' };
	}
	if (!hash.comparePassword (password, user.password_hash)) {
		throw { code: 'WRONG_PASSWORD', message: 'Incorrect password' };
	}
	const token = fastify.jwt.sign({ id: user.id, username: user.username, role: 'user', }, { expiresIn: '1h' });

	return { token: token };
}

function updateUserImage (id, imageUrl) {
	const user = db.prepare ("SELECT image_url FROM users WHERE id = ?").get (id);
	if (!user) {
		throw { code: 'NO_USER', message: 'No such user' };
	}
	const stmt = db.prepare ("UPDATE users SET image_url = ? WHERE id = ?");
	stmt.run (imageUrl, id);
	return getUserById (id);
}

module.exports = { getAllUsers, getUserById, createUser, deleteUser, loginUser, updateUserImage };
