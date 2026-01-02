const db = require("../db/db_config");
const path = require("path");
const fs = require("fs");
const hash = require("../utils/hash");
const Fa2 = require("../utils/2fa");
const {
  validateUsername,
  validatePassword,
  validateEmail,
} = require("../utils/validation");

function getAllUsers() {
  return db
    .prepare(
<<<<<<< HEAD
      "SELECT id, username, email, bio, pong_matches_played, pong_matches_won, checkers_matches_played, checkers_matches_won, scores_count, image_url FROM users"
=======
      "SELECT id, username, email, bio, pong_matches_played as matches_played, pong_matches_won as matches_won, scores_count, image_url FROM users"
>>>>>>> c0d9462 (wewe push push chat)
    )
    .all();
}

function getUserById(id) {
  return db
    .prepare(
<<<<<<< HEAD
      "SELECT id, username, email, bio, pong_matches_played, pong_matches_won, checkers_matches_played, checkers_matches_won, scores_count, two_factor_enabled, two_factor_secret, image_url FROM users WHERE id = ?"
=======
      "SELECT id, username, email, bio, pong_matches_played as matches_played, pong_matches_won as matches_won, scores_count, two_factor_enabled, two_factor_secret, image_url FROM users WHERE id = ?"
>>>>>>> c0d9462 (wewe push push chat)
    )
    .get(id);
}

function getUserByUsername(username) {
  return db
    .prepare(
<<<<<<< HEAD
      "SELECT id, username, email, bio, pong_matches_played, pong_matches_won, checkers_matches_played, checkers_matches_won, scores_count, two_factor_enabled, two_factor_secret, image_url FROM users WHERE username = ?"
=======
      "SELECT id, username, email, bio, pong_matches_played as matches_played, pong_matches_won as matches_won, scores_count, two_factor_enabled, two_factor_secret, image_url FROM users WHERE username = ?"
>>>>>>> c0d9462 (wewe push push chat)
    )
    .get(username);
}

function getUserByEmail(email) {
  return db
    .prepare(
<<<<<<< HEAD
      "SELECT id, username, email, bio, pong_matches_played, pong_matches_won, checkers_matches_played, checkers_matches_won, scores_count, two_factor_enabled, two_factor_secret, image_url FROM users WHERE email = ?"
=======
      "SELECT id, username, email, bio, pong_matches_played as matches_played, pong_matches_won as matches_won, scores_count, two_factor_enabled, two_factor_secret, image_url FROM users WHERE email = ?"
>>>>>>> c0d9462 (wewe push push chat)
    )
    .get(email);
}

function getUserByPartOfUsername(username) {
  const users = db.prepare("SELECT id, username FROM users").all();
  return users.filter((u) => u.username.includes(username));
}

function createUser(userName, password, email) {
  try {
    // Validate username: 3-20 chars, alphanumeric only
    const usernameValidation = validateUsername(userName);
    if (!usernameValidation.valid) {
      throw { code: "INVALID_INPUT", message: usernameValidation.error };
    }
    userName = usernameValidation.value;

    // Validate password: min 8 chars
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      throw { code: "INVALID_INPUT", message: passwordValidation.error };
    }

    // Validate email: proper email format
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      throw { code: "INVALID_INPUT", message: emailValidation.error };
    }
    email = emailValidation.value;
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
      // Check if it's email or username that's duplicated
      if (err.message && err.message.includes("email")) {
        throw { code: "USER_EXISTS", message: "Email already registered" };
      }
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
  const user = db
    .prepare("SELECT * FROM users WHERE username = ?")
    .get(username);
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

  return {
    token: token,
    success: true,
    id: user.id,
    TwoFAEnabled: user.two_factor_enabled,
  };
}

function updateUserPassword(id, newPassword, oldPassword) {
  const user = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(id);
  if (!user) {
    throw { code: "NO_USER", message: "No such user" };
  }

  // Validate old password
  if (!hash.comparePassword(oldPassword, user.password_hash)) {
    throw { code: "WRONG_PASSWORD", message: "Incorrect old password" };
  }

  // Validate new password
  const passwordValidation = validatePassword(newPassword);
  if (!passwordValidation.valid) {
    throw { code: "INVALID_INPUT", message: passwordValidation.error };
  }

  const newHashedPassword = hash.hashPassword(passwordValidation.value);
  const stmt = db.prepare("UPDATE users SET password_hash = ? WHERE id = ?");
  stmt.run(newHashedPassword, id);
  return getUserById(id);
}

function updateUserUsername(id, newUsername) {
  const user = db.prepare("SELECT username FROM users WHERE id = ?").get(id);
  if (!user) {
    throw { code: "NO_USER", message: "No such user" };
  }

  // Validate new username
  const usernameValidation = validateUsername(newUsername);
  if (!usernameValidation.valid) {
    throw { code: "INVALID_INPUT", message: usernameValidation.error };
  }
  newUsername = usernameValidation.value;

  if (getUserByUsername(newUsername)) {
    throw { code: "USER_EXISTS", message: "Username already taken" };
  }

  const stmt = db.prepare("UPDATE users SET username = ? WHERE id = ?");
  stmt.run(newUsername, id);
  return getUserById(id);
}

function updateUserEmail(id, newEmail) {
  const user = db.prepare("SELECT email FROM users WHERE id = ?").get(id);
  if (!user) {
    throw { code: "NO_USER", message: "No such user" };
  }

  // Validate new email
  const emailValidation = validateEmail(newEmail);
  if (!emailValidation.valid) {
    throw { code: "INVALID_INPUT", message: emailValidation.error };
  }
  newEmail = emailValidation.value;

  const stmt = db.prepare("UPDATE users SET email = ? WHERE id = ?");
  stmt.run(newEmail, id);
  return getUserById(id);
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

function updateUserBio(id, bio) {
  const user = db.prepare("SELECT bio FROM users WHERE id = ?").get(id);
  if (!user) {
    throw { code: "NO_USER", message: "No such user" };
  }
  const stmt = db.prepare("UPDATE users SET bio = ? WHERE id = ?");
  stmt.run(bio, id);
  return getUserById(id);
}

function updateUserSocialLinks(id, github, linkedin, instagram) {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  if (!user) {
    throw { code: "NO_USER", message: "No such user" };
  }
  if (github !== null && github !== undefined) {
    const stmt = db.prepare("UPDATE users SET github = ? WHERE id = ?");
    stmt.run(github, id);
  }
  if (linkedin !== null && linkedin !== undefined) {
    const stmt = db.prepare("UPDATE users SET linkedin = ? WHERE id = ?");
    stmt.run(linkedin, id);
  }
  if (instagram !== null && instagram !== undefined) {
    const stmt = db.prepare("UPDATE users SET instagram = ? WHERE id = ?");
    stmt.run(instagram, id);
  }
  return getUserById(id);
}

function followUser(followerId, followedId) {
  const { validateFollowAction } = require("../utils/validation");

  // Validate both IDs and ensure they're different
  const validation = validateFollowAction(followerId, followedId);
  if (!validation.valid) {
    throw { code: "INVALID_INPUT", message: validation.error };
  }

  // Check if already following
  const existing = db
    .prepare(
      "SELECT 1 FROM followers WHERE follower_id = ? AND followed_id = ?"
    )
    .get(validation.value.followerId, validation.value.targetId);

  if (existing) {
    return { code: "NO_CONTENT", message: "Already following" };
  }

  db.prepare(
    "INSERT INTO followers (follower_id, followed_id) VALUES (?, ?)"
  ).run(validation.value.followerId, validation.value.targetId);
  return { code: "NO_CONTENT", message: "Followed successfully" };
}

function unfollowUser(followerId, followedId) {
  db.prepare(
    "DELETE FROM followers WHERE follower_id = ? AND followed_id = ?"
  ).run(followerId, followedId);
  return { code: "NO_CONTENT", message: "Unfollowed successfully" };
}

function isFollowing(followerId, followedId) {
  const result = db
    .prepare(
      "SELECT 1 FROM followers WHERE follower_id = ? AND followed_id = ?"
    )
    .get(followerId, followedId);
  return !!result;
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

function getFollowing(userId) {
  return db
    .prepare(
      `
		SELECT u.id, u.username
		FROM users u
		JOIN followers f ON u.id = f.followed_id
		WHERE f.follower_id = ?
	`
    )
    .all(userId);
}

function blockUser(blockerId, blockedId) {
  db.prepare("INSERT INTO block (blocker_id, blocked_id) VALUES (?, ?)").run(
    blockerId,
    blockedId
  );
  return { code: "NO_CONTENT", message: "User blocked successfully" };
}

function unblockUser(blockerId, blockedId) {
  db.prepare("DELETE FROM block WHERE blocker_id = ? AND blocked_id = ?").run(
    blockerId,
    blockedId
  );
  return { code: "NO_CONTENT", message: "User unblocked successfully" };
}

function getBlockedUsers(userId) {
  return db.prepare(`SELECT * FROM block WHERE blocker_id = ?`).all(userId);
}

async function setupTwoFactorAuth(userId) {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
  if (!user) {
    throw { code: "NO_USER", message: "User not found" };
  }

  // Generate secret and QR code
  const secret = Fa2.generate2FASecret(user.username);

  // Save the secret but don't enable 2FA yet
  const stmt = db.prepare(
    "UPDATE users SET two_factor_secret = ? WHERE id = ?"
  );
  stmt.run(secret.base32, userId);

  const qrCodeUrl = await Fa2.generate2FAQRCode(secret);

  return {
    qrCodeUrl: qrCodeUrl,
    secret: secret.base32,
    message: "Scan the QR code with your authenticator app"
  };
}

async function enableTwoFactorAuth(userId) {
  // Simply enable 2FA (secret should already be set from setup)
  const stmt = db.prepare(
    "UPDATE users SET two_factor_enabled = 1 WHERE id = ?"
  );
  stmt.run(userId);

  // Generate backup codes
  const backupCodes = [];
  for (let i = 0; i < 10; i++) {
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    backupCodes.push(code);
  }

  return {
    success: true,
    message: "Two-factor authentication enabled successfully",
    backupCodes: backupCodes,
  };
}

function disableTwoFactorAuth(userId) {
  const stmt = db.prepare(
    "UPDATE users SET two_factor_enabled = 0 WHERE id = ?"
  );
  stmt.run(userId);
  const stmt2 = db.prepare(
    "UPDATE users SET two_factor_secret = NULL WHERE id = ?"
  );
  stmt2.run(userId);
}

function verifyUserPassword(userId, password) {
  const user = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(userId);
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
  getUserByEmail,
  createUser,
  deleteUser,
  loginUser,
  updateUserPassword,
  updateUserUsername,
  updateUserEmail,
  updateUserImage,
  updateUserBio,
  updateUserSocialLinks,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  isFollowing,
  blockUser,
  unblockUser,
  getBlockedUsers,
  getUserByPartOfUsername,
  getUserByUsername,
  setupTwoFactorAuth,
  enableTwoFactorAuth,
  disableTwoFactorAuth,
  verifyUserPassword,
};
