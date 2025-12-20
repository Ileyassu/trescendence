const UserService = require("../services/UserService");
const Fa2 = require("../utils/2fa");
const { validateUserId, validateAvatarFile, sanitizeText } = require("../utils/validation");
const { ValidationError, AuthenticationError, NotFoundError, ConflictError, ForbiddenError } = require("../utils/errorHandler");
const time = require("../utils/time");

const green = '\x1b[32m';
const red = '\x1b[31m';
const reset = '\x1b[0m';
const bold = '\x1b[1m';

// Sanitize OAuth profile data to prevent XSS
function sanitizeOAuthData(text) {
	if (!text) return text;
	// Remove HTML special characters and limit length
	return sanitizeText(text).substring(0, 50);
}

function getMain(request, reply)
{
	const body = UserService.fs.readFileSync(__dirname + "/../index.html", "utf-8");
	reply.header("content-type", "text/html").send(body);
}


function getAllUsers(request, reply)
{
	return reply.send(UserService.getAllUsers());
}

function getUserById(request, reply)
{
	const { id } = request.params;

	// Validate ID is a positive integer
	const validation = validateUserId(id, 'User ID');
	if (!validation.valid)
		throw ValidationError(validation.error);

	const res = UserService.getUserById(validation.value);
	if (!res)
		throw NotFoundError('User not found');
	return reply.send(res);
}

function deleteUser(request, reply)
{
	const { id } = request.params;
	const password = request.body.password;
	try
	{
		const res = UserService.deleteUser(id, password);
	console.log(`${time()} ${red}${bold}[INFO]${reset} ${bold}User deleted - ID: ${id}${reset}`);
		return reply.code(204).send(res);
	}
	catch (err)
	{
		if (err.code === 'NO_USER')
			throw NotFoundError('User not found');
		throw AuthenticationError('Invalid password');
	}
}

function createUser(request, reply)
{
	let username, password, email;
	if (request.body)
	{
		username = request.body.username;
		password = request.body.password;
		email = request.body.email;
	}
	if (!username || !password || !email)
	{
		throw ValidationError('username, email and password required');
	}
	try
	{
		const userInfo = UserService.createUser(username, password, email);
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User created - ID: ${userInfo.id}, Username: ${username}${reset}`);
		return reply.code(201).send({ success: true });
	}
	catch (err)
	{
		if (err.code === 'USER_EXISTS')
			throw ConflictError('username already exists');
		if (err.code === 'INVALID_INPUT')
			throw ValidationError(err.message);
		throw err;
	}
}

function loginUser(request, reply)
{
	const username = request.body.username;
	const password = request.body.password;
	if (!username || !password)
		throw ValidationError('username and password required');
	try
	{
		const user = UserService.loginUser(username, password, request.server);
		if (user.TwoFAEnabled) {
			return reply.send({
				id: user.id,
				success: true,
				two_factor_required: true
			});
		}
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in - ID: ${user.id}, Username: ${username}${reset}`);
		return reply.send(user);
	}
	catch (err)
	{
		throw AuthenticationError('invalid username or password');
	}
}

async function googleLogin(request, reply)
{
	const token = await request.server.googleOAuth2.getAccessTokenFromAuthorizationCodeFlow(request);
	const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
		headers: {
			'Authorization': `Bearer ${token.token.access_token}`
		}
	});
	const profile = await res.json();
	if (!profile.name || !profile.email)
		throw ValidationError('Google account has no name or email');

	// Sanitize OAuth profile data
	const sanitizedName = sanitizeOAuthData(profile.name);
	const sanitizedEmail = sanitizeOAuthData(profile.email);

	let user = UserService.getUserByUsername(sanitizedName);
	if (!user)
	{
		const randomPassword = Math.random().toString(36).slice(-8);
		user = UserService.createUser(sanitizedName, randomPassword, sanitizedEmail);
		const image = await fetch(profile.picture);
		if (image.ok)
		{
			const arrayBuffer = await image.arrayBuffer();
			const buffer = Buffer.from(arrayBuffer);
			const fileName = `user_${user.id}_${Date.now()}.jpg`;
			const filePath = UserService.path.join(__dirname, '../../../uploads', fileName);
			UserService.fs.writeFileSync(filePath, buffer);
			UserService.updateUserImage(user.id, filePath);
		}
	}
	const jwtToken = request.server.jwt.sign({ id: user.id, username: user.username, role: 'user' }, { expiresIn: '1h' });
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in - ID: ${user.id}, Username: ${user.username}${reset}`);
	return reply.redirect(`http://localhost:5173/auth/callback?token=${jwtToken}&userId=${user.id}`);
}

async function intraLogin(request, reply)
{
	const token = await request.server['42IntraOAuth2'].getAccessTokenFromAuthorizationCodeFlow(request);
	const res = await fetch('https://api.intra.42.fr/v2/me', {
		headers: {
			'Authorization': `Bearer ${token.token.access_token}`
		}
	});
	const profile = await res.json();
	if (!profile.login || !profile.email)
		throw ValidationError('42 Intra account has no login or email');

	// Sanitize OAuth profile data
	const sanitizedLogin = sanitizeOAuthData(profile.login);
	const sanitizedEmail = sanitizeOAuthData(profile.email);

	let user = UserService.getUserByUsername(sanitizedLogin);
	if (!user)
	{
		const randomPassword = Math.random().toString(36).slice(-8);
		user = UserService.createUser(sanitizedLogin, randomPassword, sanitizedEmail);
		if (profile.image && profile.image.link)
		{
			const image = await fetch(profile.image.link);
			if (image.ok)
			{
				const arrayBuffer = await image.arrayBuffer();
				const buffer = Buffer.from(arrayBuffer);
				const fileName = `user_${user.id}_${Date.now()}.jpg`;
				const filePath = UserService.path.join(__dirname, '../../../uploads', fileName);
				UserService.fs.writeFileSync(filePath, buffer);
				UserService.updateUserImage(user.id, filePath);
			}
		}
	}
	const jwtToken = request.server.jwt.sign({ id: user.id, username: user.username, role: 'user' }, { expiresIn: '1h' });
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in - ID: ${user.id}, Username: ${user.username}${reset}`);
	return reply.redirect(`http://localhost:5173/auth/callback?token=${jwtToken}&userId=${user.id}`);
}

async function githubLogin(request, reply)
{
	const token = await request.server.githubOAuth2.getAccessTokenFromAuthorizationCodeFlow(request);
	const res = await fetch('https://api.github.com/user', {
		headers: {
			'Authorization': `Bearer ${token.token.access_token}`
		}
	});
	const profile = await res.json();
	if (!profile.login)
		throw ValidationError('GitHub account has no login');

	// Sanitize OAuth profile data
	const sanitizedLogin = sanitizeOAuthData(profile.login);
	const sanitizedEmail = sanitizeOAuthData(profile.login + '@github.com');

	let user = UserService.getUserByUsername(sanitizedLogin);
	if (!user)
	{
		const randomPassword = Math.random().toString(36).slice(-8);
		user = UserService.createUser(sanitizedLogin, randomPassword, sanitizedEmail);
		if (profile.avatar_url)
		{
			const image = await fetch(profile.avatar_url);
			if (image.ok)
			{
				const arrayBuffer = await image.arrayBuffer();
				const buffer = Buffer.from(arrayBuffer);
				const fileName = `user_${user.id}_${Date.now()}.jpg`;
				const filePath = UserService.path.join(__dirname, '../../../uploads', fileName);
				UserService.fs.writeFileSync(filePath, buffer);
				UserService.updateUserImage(user.id, filePath);
			}
		}
	}
	const jwtToken = request.server.jwt.sign({ id: user.id, username: user.username, role: 'user' }, { expiresIn: '1h' });
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in - ID: ${user.id}, Username: ${user.username}${reset}`);
	return reply.redirect(`http://localhost:5173/auth/callback?token=${jwtToken}&userId=${user.id}`);
}

async function updateUserPassword(request, reply)
{
	const { id } = request.params;
	const { oldPassword, newPassword } = request.body;

	// Validate user ID
	const idValidation = validateUserId(id, 'User ID');
	if (!idValidation.valid)
		throw ValidationError(idValidation.error);

	if (!oldPassword || !newPassword)
		throw ValidationError('oldPassword and newPassword are required');

	try {
		UserService.updateUserPassword(idValidation.value, newPassword, oldPassword);
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User password updated - ID: ${idValidation.value}${reset}`);
		return reply.send({ message: 'Password updated successfully', success: true });
	} catch (err) {
		if (err.code === 'NO_USER')
			throw NotFoundError('User not found');
		if (err.code === 'WRONG_PASSWORD')
			throw AuthenticationError('Incorrect old password');
		throw err;
	}
}

async function updateUserUsername(request, reply)
{
	const { id } = request.params;
	const { newUsername } = request.body;

	// Validate user ID
	const idValidation = validateUserId(id, 'User ID');
	if (!idValidation.valid)
		throw ValidationError(idValidation.error);

	if (!newUsername)
		throw ValidationError('newUsername is required');

	try {
		UserService.updateUserUsername(idValidation.value, newUsername);
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User username updated - ID: ${idValidation.value}${reset}`);
		return reply.send({ message: 'Username updated successfully', success: true });
	} catch (err) {
		if (err.code === 'NO_USER')
			throw NotFoundError('User not found');
		if (err.code === 'USER_EXISTS')
			throw ConflictError('Username already taken');
		throw err;
	}
}

async function updateUserEmail(request, reply)
{
	const { id } = request.params;
	const { newEmail } = request.body;
	// Validate user ID
	const idValidation = validateUserId(id, 'User ID');
	if (!idValidation.valid)
		throw ValidationError(idValidation.error);
	if (!newEmail)
		throw ValidationError('newEmail is required');
	try {
		UserService.updateUserEmail(idValidation.value, newEmail);
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User email updated - ID: ${idValidation.value}${reset}`);
		return reply.send({ message: 'Email updated successfully', success: true });
	} catch (err) {
		if (err.code === 'NO_USER')
			throw NotFoundError('User not found');
		if (err.code === 'USER_EXISTS')
			throw ConflictError('Email already taken');
		throw err;
	}
}

async function updateUserImage(request, reply)
{
	const { id } = request.params;

	// Validate user ID
	const idValidation = validateUserId(id, 'User ID');
	if (!idValidation.valid)
		throw ValidationError(idValidation.error);

	const data = await request.file();
	if (!data)
		throw ValidationError('file required');

	const user = UserService.getUserById(idValidation.value);
	if (!user)
		throw NotFoundError('User not found');

		// Get file info
		const mimetype = data.mimetype;
		const buffer = await data.toBuffer();
		const fileSize = buffer.length;

		// Validate file (mimetype: jpeg/png only, max size)
		const fileValidation = validateAvatarFile(data, mimetype, fileSize);
		if (!fileValidation.valid)
			throw ValidationError(fileValidation.error);

		const fileExt = UserService.path.extname(data.filename).toLowerCase();
		const fileName = `user_${idValidation.value}_${Date.now()}${fileExt}`;
		const filePath = UserService.path.join(__dirname, '../../../uploads', fileName);
		const uploadsDir = UserService.path.join(__dirname, '../../../uploads');
		if (!UserService.fs.existsSync(uploadsDir))
		{
			UserService.fs.mkdirSync(uploadsDir, { recursive: true });
		}
		const defaultImagePath = UserService.path.join(__dirname, "../../../uploads/default_profile.png");
		if (user.image_url !== defaultImagePath && UserService.fs.existsSync(user.image_url))
		{
			UserService.fs.unlinkSync(user.image_url);
		}
	UserService.fs.writeFileSync(filePath, buffer);
	UserService.updateUserImage(idValidation.value, filePath);
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User image updated - ID: ${idValidation.value}${reset}`);
	return reply.send({
		message: 'Image updated successfully',
		image_url: filePath
	});
}

async function updateUserBio(request, reply)
{
	const { id } = request.params;
	const { bio } = request.body;

	// Validate user ID
	const idValidation = validateUserId(id, 'User ID');
	if (!idValidation.valid)
		throw ValidationError(idValidation.error);

	// Sanitize bio input
	const sanitizedBio = sanitizeText(bio);

	const user = UserService.getUserById(idValidation.value);
	if (!user)
		throw NotFoundError('User not found');

	UserService.updateUserBio(idValidation.value, sanitizedBio);
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User bio updated - ID: ${idValidation.value}${reset}`);
	return reply.send({
		message: 'Bio updated successfully',
		bio: sanitizedBio
	});
}

async function getUserImage(request, reply)
{
	const { id } = request.params;
	const user = UserService.getUserById(id);
	if (!user)
		throw NotFoundError('User not found');
	if (!user.image_url || !UserService.fs.existsSync(user.image_url))
		throw NotFoundError('Image not found');
	const imageBuffer = UserService.fs.readFileSync(user.image_url);
	const fileExt = UserService.path.extname(user.image_url).toLowerCase();
	let contentType = `image/${fileExt.slice(1)}`;
	return reply.type(contentType).send(imageBuffer);
}

async function deleteUserImage(request, reply)
{
	const { id } = request.params;
	const user = UserService.getUserById(id);
	if (!user)
		throw NotFoundError('User not found');
	const defaultImagePath = UserService.path.join(__dirname, "../../../uploads/default_profile.png");
	if (user.image_url === defaultImagePath)
		throw ValidationError('Cannot delete default image');
	if (user.image_url && UserService.fs.existsSync(user.image_url))
		UserService.fs.unlinkSync(user.image_url);
	UserService.updateUserImage(id, defaultImagePath);
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User image deleted - ID: ${id}${reset}`);
	return reply.code(204).send({ message: 'Image deleted successfully', image_url: defaultImagePath });
}

async function updateUserSocialLinks(request, reply) {
	const { id } = request.params;
	const { github, linkedin, instagram } = request.body;

	// Validate user ID
	const idValidation = validateUserId(id, 'User ID');
	if (!idValidation.valid)
		throw ValidationError(idValidation.error);
	if (!github && !linkedin && !instagram) {
		throw ValidationError('At least one social link (github, linkedin, instagram) is required');
	}

	UserService.updateUserSocialLinks(idValidation.value, github, linkedin, instagram);
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User social links updated - ID: ${idValidation.value}${reset}`);
	return reply.send({
		message: 'Social links updated successfully',
		github,
		linkedin,
		instagram
	});
}

function followUser(request, reply)
{
	const follower_id = request.user.id;
	const followed_id = request.body.followed_id;

	// Validate followed_id is provided and is a number
	if (!followed_id)
		throw ValidationError('followed_id is required');

	const validation = validateUserId(followed_id, 'Followed user ID');
	if (!validation.valid)
		throw ValidationError(validation.error);

	try {
		const result = UserService.followUser(follower_id, validation.value);
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User followed - Follower ID: ${follower_id}, Followed ID: ${validation.value}${reset}`);
		return reply.send(result);
	} catch (err) {
		if (err.code === 'INVALID_INPUT')
			throw ValidationError(err.message);
		throw err;
	}
}

function unfollowUser(request, reply)
{
	const follower_id = request.user.id;
	const followed_id = request.body.followed_id;

	// Validate followed_id is provided and is a number
	if (!followed_id)
		throw ValidationError('followed_id is required');

	const validation = validateUserId(followed_id, 'Followed user ID');
	if (!validation.valid)
		throw ValidationError(validation.error);

	const result = UserService.unfollowUser(follower_id, validation.value);
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User unfollowed - Follower ID: ${follower_id}, Unfollowed ID: ${validation.value}${reset}`);
	return reply.send(result);
}

function getFollowers(request, reply)
{
	const followed_id = request.user.id;
	const followers = UserService.getFollowers(followed_id);
	return reply.send(followers);
}

function searchUsersByUsername(request, reply)
{
	const { username } = request.query;
	const users = UserService.getUserByPartOfUsername(username);
	return reply.send(users);
}

async function blockUser(request, reply) {
	const blockerId = request.user.id;
	const blockedId = request.body.blocked_id;

	// Validate blocked_id is provided and is a number
	if (!blockedId)
		throw ValidationError('blocked_id is required');

	const validation = validateUserId(blockedId, 'Blocked user ID');
	if (!validation.valid)
		throw ValidationError(validation.error);

	try {
		const result = UserService.blockUser(blockerId, validation.value);
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User blocked - Blocker ID: ${blockerId}, Blocked ID: ${validation.value}${reset}`);
		return reply.send(result);
	} catch (err) {
		if (err.code === 'INVALID_INPUT')
			throw ValidationError(err.message);
		throw err;
	}
}

async function unblockUser(request, reply) {
	const blockerId = request.user.id;
	const blockedId = request.body.blocked_id;

	// Validate blocked_id is provided and is a number
	if (!blockedId)
		throw ValidationError('blocked_id is required');

	const validation = validateUserId(blockedId, 'Blocked user ID');
	if (!validation.valid)
		throw ValidationError(validation.error);
	try {
		const result = UserService.unblockUser(blockerId, validation.value);
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User unblocked - Blocker ID: ${blockerId}, Unblocked ID: ${validation.value}${reset}`);
		return reply.send(result);
	} catch (err) {
		if (err.code === 'INVALID_INPUT')
			throw ValidationError(err.message);
		throw err;
	}
}

async function enableTwoFactorAuth(request, reply) {
	const { id } = request.params;

	// Security: Verify user can only enable their own 2FA
	if (request.user.id !== parseInt(id))
		throw ForbiddenError('You can only enable 2FA for your own account');

	const user = UserService.getUserById(id);
	if (!user)
		throw NotFoundError('User not found');
	if (user.two_factor_enabled)
		throw ValidationError('2FA is already enabled');
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}2FA enabled - User ID: ${id}${reset}`);
	return reply.code(201).send(await UserService.enableTwoFactorAuth(id));
}

async function disableTwoFactorAuth(request, reply) {
	const { id } = request.params;
	const { password } = request.body;

	// Security: Verify user can only disable their own 2FA
	if (request.user.id !== parseInt(id))
		throw ForbiddenError('You can only disable 2FA for your own account');

	if (!password)
		throw ValidationError('Password required to disable 2FA');

	const user = UserService.getUserById(id);
	if (!user)
		throw NotFoundError('User not found');

	// Verify password before disabling 2FA
	if (!UserService.verifyUserPassword(id, password))
		throw AuthenticationError('Invalid password');

	UserService.disableTwoFactorAuth(id);
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}2FA disabled - User ID: ${id}${reset}`);
	return reply.code(200).send({ message: '2FA disabled successfully' });
}

async function verifyTwoFactorAuth(request, reply) {
	const { id } = request.params;
	const { token: twoFactorToken } = request.body;

	if (!twoFactorToken)
		throw ValidationError('2FA token required');

	const user = UserService.getUserById(id);
	if (!user)
		throw NotFoundError('User not found');

	if (!user.two_factor_enabled || !user.two_factor_secret)
		throw ValidationError('2FA is not enabled for this account');

	const isVerified = Fa2.verify2FAToken(user.two_factor_secret, twoFactorToken);

	if (isVerified) {
		const jwtToken = request.server.jwt.sign(
			{ id: user.id, username: user.username, role: "user" },
			{ expiresIn: "24h" });
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}User logged in with 2FA - ID: ${user.id}, Username: ${user.username}${reset}`);
		return reply.send({ code: "VERIFIED", message: "Token is valid", token: jwtToken, success: true });
	}
	throw AuthenticationError('Invalid 2FA token');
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
	blockUser,
	unblockUser,
	searchUsersByUsername,
	googleLogin,
	intraLogin,
	githubLogin,
	enableTwoFactorAuth,
	disableTwoFactorAuth,
	verifyTwoFactorAuth
};
