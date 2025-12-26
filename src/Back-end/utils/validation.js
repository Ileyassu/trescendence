function validateUsername(username) {
  if (typeof username !== "string") {
    return { valid: false, error: "Username must be a string" };
  }
  if (username.length < 3 || username.length > 20) {
    return {
      valid: false,
      error: "Username must be between 3 and 20 characters",
    };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return {
      valid: false,
      error: "Username can only contain letters, numbers, and underscores",
    };
  }
  return { valid: true, value: username };
}

function validatePassword(password) {
  if (typeof password !== "string") {
    return { valid: false, error: "Password must be a string" };
  }
  if (password.length < 8) {
    return {
      valid: false,
      error: "Password must be at least 8 characters long",
    };
  }
  if (password.length > 128) {
    return { valid: false, error: "Password is too long" };
  }
  return { valid: true, value: password };
}

function validateEmail(email) {
  if (typeof email !== "string") {
    return { valid: false, error: "Email must be a string" };
  }
  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) {
    return { valid: false, error: "Invalid email format" };
  }
  if (email.length > 255) {
    return { valid: false, error: "Email is too long" };
  }
  return { valid: true, value: email.toLowerCase() };
}

function validateBio(bio) {
  if (bio === null || bio === undefined || bio === "") {
    return { valid: true, value: null };
  }
  if (typeof bio !== "string") {
    return { valid: false, error: "Bio must be a string" };
  }
  if (bio.length > 200) {
    return { valid: false, error: "Bio must be at most 200 characters" };
  }
  if (/<[^>]*>/g.test(bio)) {
    return { valid: false, error: "Bio cannot contain HTML tags" };
  }
  return { valid: true, value: sanitizeText(bio) };
}

function validateAvatarFile(file, mimetype, size) {
  if (!["image/jpeg", "image/jpg", "image/png"].includes(mimetype)) {
    return { valid: false, error: "Avatar must be JPEG or PNG format only" };
  }
  if (size > 5 * 1024 * 1024) {
    return { valid: false, error: "Avatar file size must not exceed 5MB" };
  }
  return { valid: true };
}

function validateMessage(message) {
  if (typeof message !== "string") {
    return { valid: false, error: "Message must be a string" };
  }
  if (message.length === 0) {
    return { valid: false, error: "Message cannot be empty" };
  }
  if (message.length > 500) {
    return { valid: false, error: "Message must be at most 500 characters" };
  }
  if (/<[^>]*>/g.test(message)) {
    return { valid: false, error: "Message cannot contain HTML tags" };
  }
  return { valid: true, value: escapeHtml(message) };
}

function validateChatId(chatId) {
  const numId = Number(chatId);
  if (!Number.isInteger(numId) || numId <= 0) {
    return { valid: false, error: "Chat ID must be a positive integer" };
  }
  return { valid: true, value: numId };
}

function validateUserId(userId, paramName) {
  const numId = Number(userId);
  if (!Number.isInteger(numId) || numId <= 0) {
    return { valid: false, error: `${paramName} must be a positive integer` };
  }
  return { valid: true, value: numId };
}

function validateFollowAction(followerId, targetId) {
  const followerValidation = validateUserId(followerId, "Follower ID");
  if (!followerValidation.valid) {
    return followerValidation;
  }
  const targetValidation = validateUserId(targetId, "Target ID");
  if (!targetValidation.valid) {
    return targetValidation;
  }
  if (followerValidation.value === targetValidation.value) {
    return { valid: false, error: "Cannot follow/block yourself" };
  }
  return {
    valid: true,
    value: {
      followerId: followerValidation.value,
      targetId: targetValidation.value,
    },
  };
}

function validateMatchId(matchId) {
  const numId = Number(matchId);
  if (!Number.isInteger(numId) || numId <= 0) {
    return { valid: false, error: "Match ID must be a positive integer" };
  }
  return { valid: true, value: numId };
}

function validateScore(score, paramName = "Score") {
  const numScore = Number(score);
  if (!Number.isInteger(numScore) || numScore < 0) {
    return {
      valid: false,
      error: `${paramName} must be a non-negative integer`,
    };
  }
  if (numScore > 999999) {
    return { valid: false, error: `${paramName} is too large` };
  }
  return { valid: true, value: numScore };
}

function sanitizeText(text) {
  if (!text) {
    return text;
  }
  return text.replace(/[<>\"'&]/g, "");
}

function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

module.exports = {
  validateUsername,
  validatePassword,
  validateEmail,
  validateBio,
  validateAvatarFile,
  validateMessage,
  validateChatId,
  validateUserId,
  validateFollowAction,
  validateMatchId,
  validateScore,
  sanitizeText,
  escapeHtml,
};
