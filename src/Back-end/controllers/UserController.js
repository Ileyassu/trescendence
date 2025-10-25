const UserService = require("../services/UserService");

function getMain(request, reply)
{
	const body = UserService.fs.readFileSync(__dirname + "/../../../index.html", "utf-8");
	reply.header("content-type", "text/html").send(body);
}

function postUser(request, reply)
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
		return reply.code(400).send({ error: 'username, email and password required', success: false });
	}
	try
	{
		UserService.createUser(username, password, email);
		return reply.code(201).send({ success: true });
	}
	catch (err)
	{
		if (err.code === 'USER_EXISTS')
		{
			return reply.code(409).send({ error: 'username already exists', success: false });
		}
		console.error('Unexpected error creating user:', err);
		return reply.code(500).send({ error: 'internal error', success: false });
	}
}

function getAllUsers(request, reply)
{
	return reply.send(UserService.getAllUsers());
}

function getUserById(request, reply)
{
	const { id } = request.params;
	const res = UserService.getUserById(id);
	if (!res)
	{
		return reply.code(404).send({ error: 'User not found' });
	}
	return reply.send(res);
}

function deleteUser(request, reply)
{
	const { id } = request.params;
	const password = request.body.password;
	try
	{
		const res = UserService.deleteUser(id, password);
		return reply.code(204).send(res);
	}
	catch (err)
	{
		if (err.code === 'NO_USER')
			return reply.code(404).send(err);
		return reply.code(401).send(err);
	}
}

function loginUser(request, reply)
{
	const username = request.body.username;
	const password = request.body.password;
	if (!username || !password)
	{
		return reply.code(400).send({ error: 'username and password required', success: false });
	}
	try
	{
		const user = UserService.loginUser(username, password, request.server);
		return reply.send(user);
	}
	catch (err)
	{
		return reply.code(401).send({ error: 'invalid username or password', success: false });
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
	console.log(profile);
	if (!profile.name || !profile.email)
	{
		return reply.code(400).send({ error: 'Google account has no name or email', success: false });
	}
	let user = UserService.getUserByUsername(profile.name);
	if (!user)
	{
		const randomPassword = Math.random().toString(36).slice(-8);
		try
		{
			user = UserService.createUser(profile.name, randomPassword, profile.email);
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
		catch (err)
		{
			console.error('Error creating user from Google profile:', err);
			return reply.code(500).send({ error: 'internal error', success: false });
		}
	}
	const jwtToken = request.server.jwt.sign({ id: user.id, username: user.username, role: 'user' }, { expiresIn: '1h' });
	return reply.send({ token: jwtToken, success: true, id: user.id });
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
	{
		return reply.code(400).send({ error: '42 Intra account has no login or email', success: false });
	}
	let user = UserService.getUserByUsername(profile.login);
	if (!user)
	{
		const randomPassword = Math.random().toString(36).slice(-8);
		try
		{
			user = UserService.createUser(profile.login, randomPassword, profile.email);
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
		catch (err)
		{
			console.error('Error creating user from 42 Intra profile:', err);
			return reply.code(500).send({ error: 'internal error', success: false });
		}
	}
	const jwtToken = request.server.jwt.sign({ id: user.id, username: user.username, role: 'user' }, { expiresIn: '1h' });
	return reply.send({ token: jwtToken, success: true, id: user.id });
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
	{
		return reply.code(400).send({ error: 'GitHub account has no login', success: false });
	}
	let user = UserService.getUserByUsername(profile.login);
	if (!user)
	{
		const randomPassword = Math.random().toString(36).slice(-8);
		try
		{
			email = profile.login + '@github.com';
			user = UserService.createUser(profile.login, randomPassword, email);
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
		catch (err)
		{
			console.error('Error creating user from GitHub profile:', err);
			return reply.code(500).send({ error: 'internal error', success: false });
		}
	}
	const jwtToken = request.server.jwt.sign({ id: user.id, username: user.username, role: 'user' }, { expiresIn: '1h' });
	return reply.send({ token: jwtToken, success: true, id: user.id });
}

async function updateUserImage(request, reply)
{
	const { id } = request.params;
	try
	{
		const data = await request.file();
		if (!data)
		{
			return reply.code(400).send({ error: 'file required' });
		}
		const user = UserService.getUserById(id);
		if (!user)
		{
			return reply.code(404).send({ error: 'User not found' });
		}
		const fileExt = UserService.path.extname(data.filename);
		const fileName = `user_${id}_${Date.now()}${fileExt}`;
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
		const buffer = await data.toBuffer();
		UserService.fs.writeFileSync(filePath, buffer);
		UserService.updateUserImage(id, filePath);
		return reply.send({
			message: 'Image updated successfully',
			image_url: filePath
		});
	}
	catch (err)
	{
		console.error('Unexpected error updating user image:', err);
		return reply.code(500).send({ error: 'internal error' });
	}
}

async function getUserImage(request, reply)
{
	const { id } = request.params;
	const user = UserService.getUserById(id);
	if (!user)
	{
		return reply.code(404).send({ error: 'User not found' });
	}
	if (!user.image_url || !UserService.fs.existsSync(user.image_url))
	{
		return reply.code(404).send({ error: 'Image not found' });
	}
	const imageBuffer = UserService.fs.readFileSync(user.image_url);
	const fileExt = UserService.path.extname(user.image_url).toLowerCase();
	let contentType = `image/${fileExt.slice(1)}`;
	return reply.type(contentType).send(imageBuffer);
}

async function deleteUserImage(request, reply)
{
	const { id } = request.params;
	try
	{
		const user = UserService.getUserById(id);
		if (!user)
		{
			return reply.code(404).send({ error: 'User not found' });
		}
		const defaultImagePath = UserService.path.join(__dirname, "../../../uploads/default_profile.png");
		if (user.image_url === defaultImagePath)
		{
			return reply.code(400).send({ error: 'Cannot delete default image' });
		}
		if (user.image_url && UserService.fs.existsSync(user.image_url))
		{
			UserService.fs.unlinkSync(user.image_url);
		}
		UserService.updateUserImage(id, defaultImagePath);
		return reply.code(204).send({ message: 'Image deleted successfully', image_url: defaultImagePath });
	}
	catch (err)
	{
		console.error('Unexpected error deleting user image:', err);
		return reply.code(500).send({ error: 'internal error' });
	}
}

function followUser(request, reply)
{
	const follower_id = request.user.id;
	const followed_id = request.body.followed_id;
	try
	{
		const result = UserService.followUser(follower_id, followed_id);
		return reply.send(result);
	}
	catch (err)
	{
		console.error('Error following user:', err);
		return reply.code(500).send({ error: 'internal error' });
	}
}

function unfollowUser(request, reply)
{
	const follower_id = request.user.id;
	const followed_id = request.body.followed_id;
	try
	{
		const result = UserService.unfollowUser(follower_id, followed_id);
		return reply.send(result);
	}
	catch (err)
	{
		console.error('Error unfollowing user:', err);
		return reply.code(500).send({ error: 'internal error' });
	}
}

function getFollowers(request, reply)
{
	const followed_id = request.user.id;
	try
	{
		const followers = UserService.getFollowers(followed_id);
		return reply.send(followers);
	}
	catch (err)
	{
		console.error('Error getting followers:', err);
		return reply.code(500).send({ error: 'internal error' });
	}
}

function searchUsersByUsername(request, reply)
{
	const { username } = request.query;
	try
	{
		const users = UserService.getUserByPartOfUsername(username);
		return reply.send(users);
	}
	catch (err)
	{
		console.error('Error searching users:', err);
		return reply.code(500).send({ error: 'internal error' });
	}
}

module.exports = {
	getMain,
	postUser,
	getAllUsers,
	getUserById,
	deleteUser,
	loginUser,
	updateUserImage,
	getUserImage,
	deleteUserImage,
	followUser,
	unfollowUser,
	getFollowers,
	searchUsersByUsername,
	googleLogin,
	intraLogin,
	githubLogin
};
