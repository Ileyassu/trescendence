const UserService = require("../services/UserService");
const NotificationService = require("../services/NotificationServices");
const { broadcastNotification } = require("./NotificationController");
const Fa2 = require("../utils/2fa");
const {
  validateUserId,
  validateAvatarFile,
  sanitizeText,
} = require("../utils/validation");
const {
  ValidationError,
  AuthenticationError,
  NotFoundError,
  ConflictError,
  ForbiddenError,
} = require("../utils/errorHandler");
const time = require("../utils/time");

const green = "\x1b[32m";
const red = "\x1b[31m";
const reset = "\x1b[0m";
const bold = "\x1b[1m";

// Sanitize OAuth profile data to prevent XSS
function sanitizeOAuthData(text) {
  if (!text) return text;
  // Remove HTML special characters and limit length
  return sanitizeText(text).substring(0, 50);
}

// Generate unique username by appending numbers if username exists
function generateUniqueUsername(baseUsername) {
  // First, sanitize the base username
  let username = baseUsername.toLowerCase().replace(/[^a-z0-9_]/g, "_");

  // Remove leading/trailing underscores and collapse multiple underscores
  username = username.replace(/^_+|_+$/g, "").replace(/_+/g, "_");

  // If username is too short after sanitization, pad it
  if (username.length < 3) {
    username = username + "_user";
  }

  // If username is too long, truncate it
  if (username.length > 20) {
    username = username.substring(0, 20);
  }

  // Remove trailing underscores after truncation
  username = username.replace(/_+$/g, "");

  // Ensure minimum length after all sanitization
  if (username.length < 3) {
    username = "user";
  }

  // Check if base username is available
  if (!UserService.getUserByUsername(username)) {
    return username;
  }

  // If taken, append random 4-digit number
  let attempts = 0;
  while (attempts < 100) {
    const randomNum = Math.floor(1000 + Math.random() * 9000);

    // Truncate base username to leave room for _#### (5 chars)
    const maxBaseLength = 20 - 5; // 20 total - 5 for "_1234"
    let truncatedBase = username.substring(0, maxBaseLength).replace(/_+$/g, "");

    // Ensure truncatedBase is not too short
    if (truncatedBase.length < 2) {
      truncatedBase = "user";
    }

    const newUsername = `${truncatedBase}_${randomNum}`;

    // Ensure the final username is valid
    if (
      newUsername.length >= 3 &&
      newUsername.length <= 20 &&
      /^[a-zA-Z0-9_]+$/.test(newUsername) &&
      !UserService.getUserByUsername(newUsername)
    ) {
      return newUsername;
    }
    attempts++;
  }

  // Fallback: use shortened base + 3-digit random
  const randomNum = Math.floor(100 + Math.random() * 900);
  const maxBaseLength = 20 - 4; // 20 total - 4 for "_123"
  let truncatedBase = username.substring(0, maxBaseLength).replace(/_+$/g, "");

  // Ensure truncatedBase is not empty or too short
  if (truncatedBase.length < 2) {
    truncatedBase = "user";
  }

  const finalUsername = `${truncatedBase}_${randomNum}`;

  // Final validation check
  if (finalUsername.length < 3 || finalUsername.length > 20) {
    console.error(
      `${time()} ${red}${bold}[ERROR]${reset} Generated invalid username: "${finalUsername}" (length: ${finalUsername.length})`
    );
    return "user_" + Math.floor(100 + Math.random() * 900);
  }

  return finalUsername;
}

function getMain(request, reply) {
  const body = UserService.fs.readFileSync(
    __dirname + "/../index.html",
    "utf-8"
  );
  reply.header("content-type", "text/html").send(body);
}

function getAllUsers(request, reply) {
  return reply.send(UserService.getAllUsers());
}

function getUserById(request, reply) {
  const { id } = request.params;

  // Validate ID is a positive integer
  const validation = validateUserId(id, "User ID");
  if (!validation.valid) throw ValidationError(validation.error);

  const res = UserService.getUserById(validation.value);
  if (!res) throw NotFoundError("User not found");
  return reply.send(res);
}

function deleteUser(request, reply) {
  const { id } = request.params;
  const password = request.body.password;
  try {
    const res = UserService.deleteUser(id, password);
    console.log(
      `${time()} ${red}${bold}[INFO]${reset} ${bold}User deleted - ID: ${id}${reset}`
    );
    return reply.code(204).send(res);
  } catch (err) {
    if (err.code === "NO_USER") throw NotFoundError("User not found");
    throw AuthenticationError("Invalid password");
  }
}

function createUser(request, reply) {
  let username, password, email;
  if (request.body) {
    username = request.body.username;
    password = request.body.password;
    email = request.body.email;
  }
  if (!username || !password || !email) {
    throw ValidationError("username, email and password required");
  }
  try {
    const userInfo = UserService.createUser(username, password, email);
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User created - ID: ${
        userInfo.id
      }, Username: ${username}${reset}`
    );
    return reply.code(201).send({ success: true });
  } catch (err) {
    if (err.code === "USER_EXISTS")
      throw ConflictError("username already exists");
    if (err.code === "INVALID_INPUT") throw ValidationError(err.message);
    throw err;
  }
}

function loginUser(request, reply) {
  const username = request.body.username;
  const password = request.body.password;
  if (!username || !password)
    throw ValidationError("username and password required");
  try {
    const user = UserService.loginUser(username, password, request.server);
    console.log(
      `${time()} ${green}${bold}[DEBUG]${reset} ${bold}Login - User ID: ${
        user.id
      }, 2FA Enabled: ${user.TwoFAEnabled}${reset}`
    );
    if (user.TwoFAEnabled) {
      console.log(
        `${time()} ${green}${bold}[INFO]${reset} ${bold}2FA required for user ID: ${
          user.id
        }${reset}`
      );
      return reply.send({
        id: user.id,
        success: true,
        two_factor_required: true,
      });
    }
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in - ID: ${
        user.id
      }, Username: ${username}${reset}`
    );
    return reply.send(user);
  } catch (err) {
    throw AuthenticationError("invalid username or password");
  }
}

async function googleLogin(request, reply) {
  const token =
    await request.server.googleOAuth2.getAccessTokenFromAuthorizationCodeFlow(
      request
    );
  const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: {
      Authorization: `Bearer ${token.token.access_token}`,
    },
  });
  const profile = await res.json();
  if (!profile.name || !profile.email)
    throw ValidationError("Google account has no name or email");

  // Sanitize OAuth profile data
  const sanitizedName = sanitizeOAuthData(profile.name);
  const sanitizedEmail = sanitizeOAuthData(profile.email).toLowerCase();

  // Check if user exists by email first (more reliable for OAuth)
  let user = UserService.getUserByEmail(sanitizedEmail);

  if (!user) {
    // Generate unique username if conflict exists
    const uniqueUsername = generateUniqueUsername(sanitizedName);
    const randomPassword = Math.random().toString(36).slice(-8);

    console.log(
      `${time()} ${green}${bold}[DEBUG]${reset} Generated username for OAuth: "${uniqueUsername}" (length: ${uniqueUsername.length})`
    );

    try {
      user = UserService.createUser(
        uniqueUsername,
        randomPassword,
        sanitizedEmail,
        true // Mark as OAuth user
      );
      console.log(
        `${time()} ${green}${bold}[INFO]${reset} ${bold}New OAuth user created - Username: ${uniqueUsername} (original: ${sanitizedName})${reset}`
      );
    } catch (err) {
      // If still fails, try with timestamp
      const fallbackUsername = `${sanitizedName}_${Date.now()}`;
      user = UserService.createUser(
        fallbackUsername,
        randomPassword,
        sanitizedEmail,
        true // Mark as OAuth user
      );
    }

    const image = await fetch(profile.picture);
    if (image.ok) {
      const arrayBuffer = await image.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const fileName = `user_${user.id}_${Date.now()}.jpg`;
      const filePath = UserService.path.join(
        __dirname,
        "../../../uploads",
        fileName
      );
      UserService.fs.writeFileSync(filePath, buffer);
      UserService.updateUserImage(user.id, filePath);
    }
  }
  const jwtToken = request.server.jwt.sign(
    { id: user.id, username: user.username, role: "user" },
    { expiresIn: "7d" }
  );

  // Check if 2FA is enabled
  if (user.two_factor_enabled) {
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}2FA required for Google OAuth user ID: ${
        user.id
      }${reset}`
    );
    return reply.redirect(
      `http://localhost:5173/verify-2fa?tempUserId=${user.id}`
    );
  }

  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in - ID: ${
      user.id
    }, Username: ${user.username}${reset}`
  );

  // Redirect to frontend with token in URL fragment (not query param, so not sent to server)
  return reply.redirect(
    `http://localhost:5173/auth/callback#token=${jwtToken}&userId=${user.id}`
  );
}

async function intraLogin(request, reply) {
  let profile;
  try {
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}42 Intra OAuth callback received${reset}`
    );

    const token = await request.server[
      "42IntraOAuth2"
    ].getAccessTokenFromAuthorizationCodeFlow(request);

    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}42 Intra token obtained successfully${reset}`
    );

    const res = await fetch("https://api.intra.42.fr/v2/me", {
      headers: {
        Authorization: `Bearer ${token.token.access_token}`,
      },
    });

    if (!res.ok) {
      console.error(
        `${time()} ${red}${bold}[ERROR]${reset} ${bold}Failed to fetch 42 Intra profile: ${
          res.status
        } ${res.statusText}${reset}`
      );
      throw AuthenticationError(
        `Failed to fetch 42 Intra profile: ${res.status}`
      );
    }

    profile = await res.json();
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}42 Intra profile fetched for user: ${
        profile.login
      }${reset}`
    );

    if (!profile.login || !profile.email)
      throw ValidationError("42 Intra account has no login or email");
  } catch (error) {
    console.error(
      `${time()} ${red}${bold}[ERROR]${reset} ${bold}42 Intra OAuth error: ${
        error.message
      }${reset}`
    );
    throw error;
  }

  // Sanitize OAuth profile data
  const sanitizedLogin = sanitizeOAuthData(profile.login);
  const sanitizedEmail = sanitizeOAuthData(profile.email).toLowerCase();

  // Check if user exists by email first
  let user = UserService.getUserByEmail(sanitizedEmail);

  if (!user) {
    // Generate unique username if conflict exists
    const uniqueUsername = generateUniqueUsername(sanitizedLogin);
    const randomPassword = Math.random().toString(36).slice(-8);

    console.log(
      `${time()} ${green}${bold}[DEBUG]${reset} Generated username for 42 OAuth: "${uniqueUsername}" (length: ${uniqueUsername.length})`
    );

    try {
      user = UserService.createUser(
        uniqueUsername,
        randomPassword,
        sanitizedEmail,
        true // Mark as OAuth user
      );
      console.log(
        `${time()} ${green}${bold}[INFO]${reset} ${bold}New OAuth user created - Username: ${uniqueUsername} (original: ${sanitizedLogin})${reset}`
      );
    } catch (err) {
      const fallbackUsername = `${sanitizedLogin}_${Date.now()}`;
      user = UserService.createUser(
        fallbackUsername,
        randomPassword,
        sanitizedEmail,
        true // Mark as OAuth user
      );
    }

    if (profile.image && profile.image.link) {
      const image = await fetch(profile.image.link);
      if (image.ok) {
        const arrayBuffer = await image.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const fileName = `user_${user.id}_${Date.now()}.jpg`;
        const filePath = UserService.path.join(
          __dirname,
          "../../../uploads",
          fileName
        );
        UserService.fs.writeFileSync(filePath, buffer);
        UserService.updateUserImage(user.id, filePath);
      }
    }
  }
  const jwtToken = request.server.jwt.sign(
    { id: user.id, username: user.username, role: "user" },
    { expiresIn: "7d" }
  );

  // Check if 2FA is enabled
  if (user.two_factor_enabled) {
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}2FA required for 42 Intra OAuth user ID: ${
        user.id
      }${reset}`
    );
    return reply.redirect(
      `http://localhost:5173/verify-2fa?tempUserId=${user.id}`
    );
  }

  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in - ID: ${
      user.id
    }, Username: ${user.username}${reset}`
  );

  // Redirect to frontend with token in URL fragment (not query param, so not sent to server)
  return reply.redirect(
    `http://localhost:5173/auth/callback#token=${jwtToken}&userId=${user.id}`
  );
}

async function githubLogin(request, reply) {
  try {
    const token =
      await request.server.githubOAuth2.getAccessTokenFromAuthorizationCodeFlow(
        request
      );

    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}GitHub OAuth: Token received${reset}`
    );

    const res = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${token.token.access_token}`,
      },
    });

    if (!res.ok) {
      console.log(
        `${time()} ${red}${bold}[ERROR]${reset} ${bold}GitHub API error: ${
          res.status
        } ${res.statusText}${reset}`
      );
      throw ValidationError("Failed to fetch GitHub profile");
    }

    const profile = await res.json();
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}GitHub profile received: ${
        profile.login || "no login"
      }${reset}`
    );

    if (!profile.login) {
      console.log(
        `${time()} ${red}${bold}[ERROR]${reset} ${bold}GitHub profile data:${reset}`,
        JSON.stringify(profile, null, 2)
      );
      throw ValidationError("GitHub account has no login");
    }

    // Sanitize OAuth profile data
    const sanitizedLogin = sanitizeOAuthData(profile.login);
    // GitHub might not provide email, generate one
    const sanitizedEmail = profile.email
      ? sanitizeOAuthData(profile.email).toLowerCase()
      : sanitizeOAuthData(`${profile.login}@github.oauth`).toLowerCase();

    console.log(
      `[DEBUG] GitHub OAuth - login: "${sanitizedLogin}", email: "${sanitizedEmail}"`
    );

    // Check if user exists by email first
    let user = UserService.getUserByEmail(sanitizedEmail);

    console.log(
      `[DEBUG] User found by email: ${
        user ? "YES (ID: " + user.id + ")" : "NO"
      }`
    );

    if (!user) {
      // User doesn't exist, create new one
      const uniqueUsername = generateUniqueUsername(sanitizedLogin);
      const randomPassword = Math.random().toString(36).slice(-8);

      console.log(
        `[DEBUG] Creating new GitHub OAuth user with username: "${uniqueUsername}" (length: ${uniqueUsername.length})`
      );

      try {
        user = UserService.createUser(
          uniqueUsername,
          randomPassword,
          sanitizedEmail,
          true // Mark as OAuth user
        );
        console.log(
          `${time()} ${green}${bold}[INFO]${reset} ${bold}New OAuth user created - Username: ${uniqueUsername}${reset}`
        );
      } catch (err) {
        console.log(
          `[ERROR] Failed to create user: ${err.message || JSON.stringify(err)}`
        );

        // If email already exists, this shouldn't happen as we checked above
        // But if it does, try to fetch the user again
        if (err.message && err.message.includes("Email")) {
          console.log(`[INFO] Email conflict detected, fetching existing user`);
          user = UserService.getUserByEmail(sanitizedEmail);
          if (!user) {
            throw new Error("User exists but could not retrieve");
          }
        } else {
          // Username conflict - try with more random chars
          const fallbackUsername = `gh_${timestamp}_${Math.random()
            .toString(36)
            .slice(-4)}`;
          console.log(
            `[DEBUG] Trying fallback username: "${fallbackUsername}"`
          );
          user = UserService.createUser(
            fallbackUsername,
            randomPassword,
            sanitizedEmail,
            true // Mark as OAuth user
          );
        }
      }
    }

    // Only fetch avatar if user was just created
    if (!user) {
      throw new Error("Failed to create or retrieve user");
    }

    // Fetch and save avatar if this is a new user without an image
    if (
      profile.avatar_url &&
      user.image_url &&
      user.image_url.includes("default_profile.png")
    ) {
      const image = await fetch(profile.avatar_url);
      if (image.ok) {
        const arrayBuffer = await image.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const fileName = `user_${user.id}_${Date.now()}.jpg`;
        const filePath = UserService.path.join(
          __dirname,
          "../../../uploads",
          fileName
        );
        UserService.fs.writeFileSync(filePath, buffer);
        UserService.updateUserImage(user.id, filePath);
      }
    }

    const jwtToken = request.server.jwt.sign(
      { id: user.id, username: user.username, role: "user" },
      { expiresIn: "7d" }
    );

    // Check if 2FA is enabled
    if (user.two_factor_enabled) {
      console.log(
        `${time()} ${green}${bold}[INFO]${reset} ${bold}2FA required for GitHub OAuth user ID: ${
          user.id
        }${reset}`
      );
      return reply.redirect(
        `http://localhost:5173/verify-2fa?tempUserId=${user.id}`
      );
    }

    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in - ID: ${
        user.id
      }, Username: ${user.username}${reset}`
    );

    // Redirect to frontend with token in URL fragment (not query param, so not sent to server)
    return reply.redirect(
      `http://localhost:5173/auth/callback#token=${jwtToken}&userId=${user.id}`
    );
  } catch (error) {
    console.log(
      `${time()} ${red}${bold}[ERROR]${reset} ${bold}GitHub OAuth error: ${
        error.message
      }${reset}`
    );
    // Redirect to login with error
    return reply.redirect(
      `http://localhost:5173/login?error=github_auth_failed`
    );
  }
}

async function updateUserPassword(request, reply) {
  const { id } = request.params;
  const { oldPassword, newPassword } = request.body;

  // Validate user ID
  const idValidation = validateUserId(id, "User ID");
  if (!idValidation.valid) throw ValidationError(idValidation.error);

  if (!oldPassword || !newPassword)
    throw ValidationError("oldPassword and newPassword are required");

  try {
    UserService.updateUserPassword(
      idValidation.value,
      newPassword,
      oldPassword
    );
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User password updated - ID: ${
        idValidation.value
      }${reset}`
    );
    return reply.send({
      message: "Password updated successfully",
      success: true,
    });
  } catch (err) {
    if (err.code === "NO_USER") throw NotFoundError("User not found");
    if (err.code === "WRONG_PASSWORD")
      throw AuthenticationError("Incorrect old password");
    throw err;
  }
}

async function updateUserUsername(request, reply) {
  const { id } = request.params;
  const { newUsername } = request.body;

  // Validate user ID
  const idValidation = validateUserId(id, "User ID");
  if (!idValidation.valid) throw ValidationError(idValidation.error);

  if (!newUsername) throw ValidationError("newUsername is required");

  try {
    UserService.updateUserUsername(idValidation.value, newUsername);
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User username updated - ID: ${
        idValidation.value
      }${reset}`
    );
    return reply.send({
      message: "Username updated successfully",
      success: true,
    });
  } catch (err) {
    if (err.code === "NO_USER") throw NotFoundError("User not found");
    if (err.code === "USER_EXISTS")
      throw ConflictError("Username already taken");
    throw err;
  }
}

async function updateUserEmail(request, reply) {
  const { id } = request.params;
  const { newEmail } = request.body;
  // Validate user ID
  const idValidation = validateUserId(id, "User ID");
  if (!idValidation.valid) throw ValidationError(idValidation.error);
  if (!newEmail) throw ValidationError("newEmail is required");
  try {
    UserService.updateUserEmail(idValidation.value, newEmail);
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User email updated - ID: ${
        idValidation.value
      }${reset}`
    );
    return reply.send({ message: "Email updated successfully", success: true });
  } catch (err) {
    if (err.code === "NO_USER") throw NotFoundError("User not found");
    if (err.code === "USER_EXISTS") throw ConflictError("Email already taken");
    throw err;
  }
}

async function updateUserImage(request, reply) {
  const { id } = request.params;

  // Validate user ID
  const idValidation = validateUserId(id, "User ID");
  if (!idValidation.valid) throw ValidationError(idValidation.error);

  const data = await request.file();
  if (!data) throw ValidationError("file required");

  const user = UserService.getUserById(idValidation.value);
  if (!user) throw NotFoundError("User not found");

  // Get file info
  const mimetype = data.mimetype;
  const buffer = await data.toBuffer();
  const fileSize = buffer.length;

  // Validate file (mimetype: jpeg/png only, max size)
  const fileValidation = validateAvatarFile(data, mimetype, fileSize);
  if (!fileValidation.valid) throw ValidationError(fileValidation.error);

  const fileExt = UserService.path.extname(data.filename).toLowerCase();
  const fileName = `user_${idValidation.value}_${Date.now()}${fileExt}`;
  const filePath = UserService.path.join(
    __dirname,
    "../../../uploads",
    fileName
  );
  const uploadsDir = UserService.path.join(__dirname, "../../../uploads");
  if (!UserService.fs.existsSync(uploadsDir)) {
    UserService.fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const defaultImagePath = UserService.path.join(
    __dirname,
    "../../../uploads/default_profile.png"
  );
  if (
    user.image_url !== defaultImagePath &&
    UserService.fs.existsSync(user.image_url)
  ) {
    UserService.fs.unlinkSync(user.image_url);
  }
  UserService.fs.writeFileSync(filePath, buffer);
  UserService.updateUserImage(idValidation.value, filePath);
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}User image updated - ID: ${
      idValidation.value
    }${reset}`
  );
  return reply.send({
    message: "Image updated successfully",
    image_url: filePath,
  });
}

async function updateUserBio(request, reply) {
  const { id } = request.params;
  const { bio } = request.body;

  // Validate user ID
  const idValidation = validateUserId(id, "User ID");
  if (!idValidation.valid) throw ValidationError(idValidation.error);

  // Sanitize bio input
  const sanitizedBio = sanitizeText(bio);

  const user = UserService.getUserById(idValidation.value);
  if (!user) throw NotFoundError("User not found");

  UserService.updateUserBio(idValidation.value, sanitizedBio);
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}User bio updated - ID: ${
      idValidation.value
    }${reset}`
  );
  return reply.send({
    message: "Bio updated successfully",
    bio: sanitizedBio,
  });
}

async function getUserImage(request, reply) {
  const { id } = request.params;
  const user = UserService.getUserById(id);
  if (!user) throw NotFoundError("User not found");
  if (!user.image_url || !UserService.fs.existsSync(user.image_url))
    throw NotFoundError("Image not found");
  const imageBuffer = UserService.fs.readFileSync(user.image_url);
  const fileExt = UserService.path.extname(user.image_url).toLowerCase();
  let contentType = `image/${fileExt.slice(1)}`;
  return reply.type(contentType).send(imageBuffer);
}

async function deleteUserImage(request, reply) {
  const { id } = request.params;
  const user = UserService.getUserById(id);
  if (!user) throw NotFoundError("User not found");

  if (!user.image_url)
    throw ValidationError("User has no image to delete");
  if (user.image_url && UserService.fs.existsSync(user.image_url))
    UserService.fs.unlinkSync(user.image_url);
  UserService.updateUserImage(id, null);
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}User image deleted - ID: ${id}${reset}`
  );
  return reply.code(204).send({
    message: "Image deleted successfully",
    image_url: null,
  });
}

async function updateUserSocialLinks(request, reply) {
  const { id } = request.params;
  const { github, linkedin, instagram } = request.body;

  // Validate user ID
  const idValidation = validateUserId(id, "User ID");
  if (!idValidation.valid) throw ValidationError(idValidation.error);
  if (!github && !linkedin && !instagram) {
    throw ValidationError(
      "At least one social link (github, linkedin, instagram) is required"
    );
  }

  UserService.updateUserSocialLinks(
    idValidation.value,
    github,
    linkedin,
    instagram
  );
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}User social links updated - ID: ${
      idValidation.value
    }${reset}`
  );
  return reply.send({
    message: "Social links updated successfully",
    github,
    linkedin,
    instagram,
  });
}

function followUser(request, reply) {
  const follower_id = request.user.id;
  const followed_id = request.body.followed_id;

  // Validate followed_id is provided and is a number
  if (!followed_id) throw ValidationError("followed_id is required");

  const validation = validateUserId(followed_id, "Followed user ID");
  if (!validation.valid) throw ValidationError(validation.error);

  try {
    const result = UserService.followUser(follower_id, validation.value);

    // Get follower user info for notification
    const followerUser = UserService.getUserById(follower_id);

    // Create notification for the followed user
    const notification = NotificationService.createNotification(
      validation.value, // user_id (who receives the notification)
      "follow", // type
      follower_id, // sender_id
      `${followerUser.username} started following you`,
      null // metadata
    );

    // Broadcast notification via WebSocket
    broadcastNotification(validation.value, notification);

    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User followed - Follower ID: ${follower_id}, Followed ID: ${
        validation.value
      }${reset}`
    );
    return reply.send(result);
  } catch (err) {
    if (err.code === "INVALID_INPUT") throw ValidationError(err.message);
    throw err;
  }
}

function unfollowUser(request, reply) {
  const follower_id = request.user.id;
  const followed_id = request.body.followed_id;

  // Validate followed_id is provided and is a number
  if (!followed_id) throw ValidationError("followed_id is required");

  const validation = validateUserId(followed_id, "Followed user ID");
  if (!validation.valid) throw ValidationError(validation.error);

  const result = UserService.unfollowUser(follower_id, validation.value);
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}User unfollowed - Follower ID: ${follower_id}, Unfollowed ID: ${
      validation.value
    }${reset}`
  );
  return reply.send(result);
}

function getFollowers(request, reply) {
  // Get the user ID from the route parameter
  const followed_id = parseInt(request.params.id);

  const validation = validateUserId(followed_id, "User ID");
  if (!validation.valid) throw ValidationError(validation.error);

  const followers = UserService.getFollowers(validation.value);
  return reply.send(followers);
}

function getFollowing(request, reply) {
  // Get the user ID from the route parameter
  const follower_id = parseInt(request.params.id);

  const validation = validateUserId(follower_id, "User ID");
  if (!validation.valid) throw ValidationError(validation.error);

  const following = UserService.getFollowing(validation.value);
  return reply.send(following);
}

function isFollowing(request, reply) {
  const follower_id = request.user.id;
  const followed_id = parseInt(request.params.id);

  const validation = validateUserId(followed_id, "User ID");
  if (!validation.valid) throw ValidationError(validation.error);

  const isFollowing = UserService.isFollowing(follower_id, validation.value);
  return reply.send({ isFollowing });
}

function searchUsersByUsername(request, reply) {
  const { username } = request.query;
  const users = UserService.getUserByPartOfUsername(username);
  return reply.send(users);
}

async function blockUser(request, reply) {
  const blockerId = request.user.id;
  const blockedId = request.body.blocked_id;

  // Validate blocked_id is provided and is a number
  if (!blockedId) throw ValidationError("blocked_id is required");

  const validation = validateUserId(blockedId, "Blocked user ID");
  if (!validation.valid) throw ValidationError(validation.error);

  try {
    const result = UserService.blockUser(blockerId, validation.value);
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User blocked - Blocker ID: ${blockerId}, Blocked ID: ${
        validation.value
      }${reset}`
    );
    return reply.send(result);
  } catch (err) {
    if (err.code === "INVALID_INPUT") throw ValidationError(err.message);
    throw err;
  }
}

async function unblockUser(request, reply) {
  const blockerId = request.user.id;
  const blockedId = request.body.blocked_id;

  // Validate blocked_id is provided and is a number
  if (!blockedId) throw ValidationError("blocked_id is required");

  const validation = validateUserId(blockedId, "Blocked user ID");
  if (!validation.valid) throw ValidationError(validation.error);
  try {
    const result = UserService.unblockUser(blockerId, validation.value);
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User unblocked - Blocker ID: ${blockerId}, Unblocked ID: ${
        validation.value
      }${reset}`
    );
    return reply.send(result);
  } catch (err) {
    if (err.code === "INVALID_INPUT") throw ValidationError(err.message);
    throw err;
  }
}

async function setupTwoFactorAuth(request, reply) {
  const { id } = request.params;

  // Security: Verify user can only setup their own 2FA
  if (request.user.id !== parseInt(id))
    throw ForbiddenError("You can only setup 2FA for your own account");

  const user = UserService.getUserById(id);
  if (!user) throw NotFoundError("User not found");

  if (user.two_factor_enabled) {
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}2FA already enabled for user ID: ${id}, returning existing info${reset}`
    );
    // If 2FA is already enabled, return a message instead of throwing error
    return reply.code(200).send({
      message: "2FA is already enabled for this account",
      already_enabled: true,
    });
  }

  // Generate secret and QR code without enabling yet
  const setupData = await UserService.setupTwoFactorAuth(id);
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}2FA setup initiated - User ID: ${id}${reset}`
  );
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Secret generated: ${
      setupData.secret
    }`
  );
  return reply.code(200).send(setupData);
}

async function enableTwoFactorAuth(request, reply) {
  const { id } = request.params;
  const { code } = request.body;

  // Security: Verify user can only enable their own 2FA
  if (request.user.id !== parseInt(id))
    throw ForbiddenError("You can only enable 2FA for your own account");

  if (!code) throw ValidationError("Verification code required");

  const user = UserService.getUserById(id);
  if (!user) throw NotFoundError("User not found");
  if (user.two_factor_enabled) throw ValidationError("2FA is already enabled");
  if (!user.two_factor_secret)
    throw ValidationError(
      "Please setup 2FA first by calling /users/:id/2fa/setup"
    );

  // Debug logging
  const now = new Date();
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Verifying 2FA code for user ${id}`
  );
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Server time: ${now.toISOString()} (Unix: ${Math.floor(
      now.getTime() / 1000
    )})`
  );
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Secret exists: ${!!user.two_factor_secret}`
  );
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Secret (first 10 chars): ${user.two_factor_secret?.substring(
      0,
      10
    )}...`
  );
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Code received: ${code}`
  );
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Secret length: ${
      user.two_factor_secret?.length
    }`
  );

  // Generate what the current token should be
  const expectedToken = Fa2.generateCurrentToken(user.two_factor_secret);
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Expected current token: ${expectedToken}`
  );

  // Try verifying with different time windows
  for (let i = -3; i <= 3; i++) {
    const testTime = Math.floor(now.getTime() / 1000) + i * 30;
    const testToken = Fa2.generateTokenAtTime(user.two_factor_secret, testTime);
    console.log(
      `${time()} ${green}${bold}[DEBUG]${reset} Token at ${
        i * 30
      }s offset: ${testToken}`
    );
  }

  // Verify the code before enabling
  const isValid = Fa2.verify2FAToken(user.two_factor_secret, code);
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Verification result: ${isValid}`
  );

  if (!isValid) throw AuthenticationError("Invalid verification code");

  // Enable 2FA and generate backup codes
  const result = await UserService.enableTwoFactorAuth(id);
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}2FA enabled - User ID: ${id}${reset}`
  );
  return reply.code(201).send(result);
}

async function disableTwoFactorAuth(request, reply) {
  const { id } = request.params;
  const { password } = request.body;

  // Security: Verify user can only disable their own 2FA
  if (request.user.id !== parseInt(id))
    throw ForbiddenError("You can only disable 2FA for your own account");

  const user = UserService.getUserById(id);
  if (!user) throw NotFoundError("User not found");

  // Check if user is OAuth user
  if (user.oauth_user) {
    // OAuth users don't have passwords, so skip password verification
    // They're already authenticated via JWT token
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}OAuth user disabling 2FA - User ID: ${id}${reset}`
    );
  } else {
    // Regular users must provide password
    if (!password) throw ValidationError("Password required to disable 2FA");

    // Verify password before disabling 2FA
    if (!UserService.verifyUserPassword(id, password))
      throw AuthenticationError("Invalid password");
  }

  UserService.disableTwoFactorAuth(id);
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}2FA disabled - User ID: ${id}${reset}`
  );
  return reply.code(200).send({ message: "2FA disabled successfully" });
}

async function verifyTwoFactorAuth(request, reply) {
  const { id } = request.params;
  const { token: twoFactorToken } = request.body;

  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} 2FA Verify - User ID: ${id}, Token: ${twoFactorToken}`
  );

  if (!twoFactorToken) throw ValidationError("2FA token required");

  const user = UserService.getUserById(id);
  if (!user) throw NotFoundError("User not found");

  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} User found - 2FA Enabled: ${
      user.two_factor_enabled
    }, Has Secret: ${!!user.two_factor_secret}`
  );

  if (!user.two_factor_enabled || !user.two_factor_secret)
    throw ValidationError("2FA is not enabled for this account");

  // Generate and log the current expected token for debugging
  const expectedToken = Fa2.generateCurrentToken(user.two_factor_secret);
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} ⚠️  EXPECTED 2FA TOKEN FOR FRONTEND: ${expectedToken}`
  );
  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Token received from frontend: ${twoFactorToken}`
  );

  const isVerified = Fa2.verify2FAToken(user.two_factor_secret, twoFactorToken);

  console.log(
    `${time()} ${green}${bold}[DEBUG]${reset} Verification result: ${isVerified}`
  );

  if (isVerified) {
    const jwtToken = request.server.jwt.sign(
      { id: user.id, username: user.username, role: "user" },
      { expiresIn: "7d" }
    );
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in with 2FA - ID: ${
        user.id
      }, Username: ${user.username}${reset}`
    );
    return reply.send({
      code: "VERIFIED",
      message: "Token is valid",
      token: jwtToken,
      success: true,
    });
  }
  throw AuthenticationError("Invalid 2FA token");
}

async function getTopPlayers(request, reply) {
  try {
    const limit = parseInt(request.query.limit) || 10;
    const players = UserService.getTopPlayers(limit);
    return reply.code(200).send({ players });
  } catch (error) {
    throw error;
  }
}

module.exports = {
  getMain,
  createUser,
  getAllUsers,
  getUserById,
  deleteUser,
  loginUser,
  updateUserPassword,
  updateUserUsername,
  updateUserEmail,
  updateUserImage,
  getUserImage,
  deleteUserImage,
  updateUserBio,
  updateUserSocialLinks,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  isFollowing,
  blockUser,
  unblockUser,
  searchUsersByUsername,
  googleLogin,
  intraLogin,
  githubLogin,
  setupTwoFactorAuth,
  enableTwoFactorAuth,
  disableTwoFactorAuth,
  verifyTwoFactorAuth,
  getTopPlayers,
};
