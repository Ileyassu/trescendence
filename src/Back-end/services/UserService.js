const db = require("../db/db_config");
const path = require("path");
const fs = require("fs");
const hash = require("../utils/hash");
const Fa2 = require("../utils/2fa");

function getAllUsers() {
	return db
		.prepare(
			"SELECT id, username, email, matches_played, matches_won, scores_count, image_url FROM users"
		)
		.all();
}

function getUserById(id) {
	return db
		.prepare(
			"SELECT id, username, email, matches_played, matches_won, scores_count, two_factor_enabled, two_factor_secret FROM users WHERE id = ?"
		)
		.get(id);
}

function getUserByUsername(username) {
	return db
		.prepare(
			"SELECT id, username, email, matches_played, matches_won, scores_count, two_factor_enabled, two_factor_secret FROM users WHERE username = ?"
		)
		.get(username);
}

function getUserByPartOfUsername(username) {
	const users = db.prepare("SELECT id, username FROM users").all();
	return users.filter((u) => u.username.includes(username));
}

function createUser(userName, password, email) {
	try {
		if (userName.length < 3 || password.length < 6) {
			throw { code: "INVALID_INPUT", message: "Username or password too short" };
		}

		if (userName.includes(" ") || userName.includes('\t') || userName.includes('\n') || password.includes(" ") || password.includes('\t') || password.includes('\n')) {
			throw { code: "INVALID_INPUT", message: "Username or password cannot contain spaces" };
		}

		if (userName.length > 10){
			throw { code: "INVALID_INPUT", message: "Username too long" };
		}
		if (!fs.existsSync(path.join(__dirname, "../../../uploads/"))) {
			fs.mkdirSync(path.join(__dirname, "../../../uploads/"));
		}
		const defaultImageUrl = path.join(
			__dirname,
			"../../../uploads/default_profile.png"
		);
		const passwordHash = hash.hashPassword(password);
		const stmt = db.prepare(
			"INSERT INTO users (username, email, password_hash, image_url) VALUES (?, ?, ?, ?)"
		);
		const info = stmt.run(userName, email, passwordHash, defaultImageUrl);

		return getUserById(info.lastInsertRowid);
	} catch (err) {
		if (err && err.code === "SQLITE_CONSTRAINT_UNIQUE") {
			throw { code: "USER_EXISTS", message: "Username already taken" };
		}
		throw err;
	}
}

function deleteUser(id, password) {
	const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
	if (!user) {
		throw { code: "NO_USER", message: "No such user" };
	}
	if (!hash.comparePassword(password, user.password_hash)) {
		throw { code: "WRONG_PASSWORD", message: "Incorrect password" };
	}
	db.prepare("DELETE FROM users WHERE id = ?").run(id);
	return { code: "NO_CONTENT", message: "User deleted successfully" };
}

function loginUser(username, password, fastify) {
	const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username);
	if (!user) {
		throw { code: "NO_USER", message: "No such user" };
	}
	if (!hash.comparePassword(password, user.password_hash)) {
		throw { code: "WRONG_PASSWORD", message: "Incorrect password" };
	}
	const token = fastify.jwt.sign(
		{ id: user.id, username: user.username, role: "user" },
		{ expiresIn: "24h" }
	);

	return { token: token, success: true, id: user.id, TwoFAEnabled: user.two_factor_enabled };
}

function updateUserImage(id, imageUrl) {
	const user = db.prepare("SELECT image_url FROM users WHERE id = ?").get(id);
	if (!user) {
		throw { code: "NO_USER", message: "No such user" };
	}
	const stmt = db.prepare("UPDATE users SET image_url = ? WHERE id = ?");
	stmt.run(imageUrl, id);
	return getUserById(id);
}

function followUser(followerId, followedId) {
	if (followerId === followedId) {
		throw { code: "CANNOT_FOLLOW_SELF", message: "Cannot follow yourself" };
	}
	db.prepare("INSERT INTO followers (follower_id, followed_id) VALUES (?, ?)").run(
		followerId,
		followedId
	);
	return { code: "NO_CONTENT", message: "Followed successfully" };
}

function unfollowUser(followerId, followedId) {
	db.prepare("DELETE FROM followers WHERE follower_id = ? AND followed_id = ?").run(
		followerId,
		followedId
	);
	return { code: "NO_CONTENT", message: "Unfollowed successfully" };
}

function getFollowers(userId) {
	return db
		.prepare(
			`
		SELECT u.id, u.username
		FROM users u
		JOIN followers f ON u.id = f.follower_id
		WHERE f.followed_id = ?
	`
		)
		.all(userId);
}

async function enableTwoFactorAuth(userId) {
	const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
	const stmt = db.prepare("UPDATE users SET two_factor_enabled = 1 WHERE id = ?");
	stmt.run(userId);
	const secret = Fa2.generate2FASecret(user.username);
	const stmt2 = db.prepare("UPDATE users SET two_factor_secret = ? WHERE id = ?");
	stmt2.run(secret.base32, userId);
	const qrcode = await Fa2.generate2FAQRCode(secret);
	return { code: "ACTIVATED", message: "Two-factor authentication enabled", qrcode : qrcode}
}

function disableTwoFactorAuth(userId) {
	const stmt = db.prepare("UPDATE users SET two_factor_enabled = 0 WHERE id = ?");
	stmt.run(userId);
	const stmt2 = db.prepare("UPDATE users SET two_factor_secret = NULL WHERE id = ?");
	stmt2.run(userId);
}

function verifyUserPassword(userId, password) {
	const user = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(userId);
	if (!user) {
		return false;
	}
	return hash.comparePassword(password, user.password_hash);
}

module.exports = {
	fs,
	path,
	getAllUsers,
	getUserById,
	createUser,
	deleteUser,
	loginUser,
	updateUserImage,
	followUser,
	unfollowUser,
	getFollowers,
	getUserByPartOfUsername,
	getUserByUsername,
	enableTwoFactorAuth,
	disableTwoFactorAuth,
	verifyUserPassword,
};
