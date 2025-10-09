const UserService = require ("../services/UserService");
const fs = require ("fs");
const path = require ("path");


function getMain (request, reply)
{
	const body = fs.readFileSync ("/home/toxic26/Desktop/ft_transcendence/index.html", "utf-8");
	reply.header ("content-type", "text/html").send (body);
}

function postUser (request, reply)
{
	let username, password;
	if (request.body) {
	  username = request.body.username;
	  password = request.body.password;
	}
	if (!username || !password) {
		return reply.code(400).send({ error: 'username and password required' });
	}
	try {
		const user = UserService.createUser (username, password);
		return reply.code(201).send(user);
	}
	catch (err) {
		if (err.code === 'USER_EXISTS') {
			return reply.code(409).send({ error: 'username already exists' });
		}
		console.error('Unexpected error creating user:', err);
		return reply.code(500).send({ error: 'internal error' });
	}
};

function getAllUsers (request, reply)
{
	return reply.send (UserService.getAllUsers());
}

function getUserById (request, reply)
{
	const { id } = request.params;
	const res = UserService.getUserById(id);
	if (!res) {
		return reply.code(404).send({ error: 'User not found' });
	}
	return reply.send(res);
}

function deleteUser (request, reply)
{
	const { id } = request.params;
	const password = request.body.password;
	try
	{
		const res = UserService.deleteUser (id, password);
		return reply.code(204).send(res);
	}
	catch (err)
	{
		if (err.code === 'NO_USER')
			return reply.code(404).send(err);
		return reply.code(401).send(err);
	}
}

function loginUser (request, reply)
{
	const username = request.body.username;
	const password = request.body.password;
	if (!username || !password) {
		return reply.code(400).send({ error: 'username and password required' });
	}
	try {
		const user = UserService.loginUser (username, password, request.server);
		return reply.send(user);
	}
	catch (err) {
		console.log (err);
		return reply.code(401).send({ error: 'invalid username or password' });
	}
}

async function updateUserImage (request, reply)
{
    const { id } = request.params;

    try {
        const data = await request.file();

        if (!data) {
            return reply.code(400).send({ error: 'file required' });
        }

        const user = UserService.getUserById(id);
        if (!user) {
            return reply.code(404).send({ error: 'User not found' });
        }

        const fileExt = path.extname(data.filename);
        const fileName = `user_${id}_${Date.now()}${fileExt}`;
        const filePath = path.join(__dirname, '../../../uploads', fileName);

        const uploadsDir = path.join(__dirname, '../../../uploads');
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }

        const defaultImagePath = path.join(__dirname, "../../../uploads/default_profile.png");
        if (user.image_url !== defaultImagePath && fs.existsSync(user.image_url)) {
            fs.unlinkSync(user.image_url);
        }

        const buffer = await data.toBuffer();
        fs.writeFileSync(filePath, buffer);

        UserService.updateUserImage(id, filePath);

        return reply.send({
            message: 'Image updated successfully',
            image_url: filePath
        });
    }
    catch (err) {
        console.error('Unexpected error updating user image:', err);
        return reply.code(500).send({ error: 'internal error' });
    }
}

async function getUserImage (request, reply)
{
	const { id } = request.params;
	const user = UserService.getUserById(id);
	if (!user) {
		return reply.code(404).send({ error: 'User not found' });
	}
	if (!user.image_url || !fs.existsSync(user.image_url)) {
		return reply.code(404).send({ error: 'Image not found' });
	}
	const imageBuffer = fs.readFileSync(user.image_url);
	const fileExt = path.extname(user.image_url).toLowerCase();
	let contentType = `image/${fileExt.slice(1)}`;

	return reply.type(contentType).send(imageBuffer);
}

async function deleteUserImage (request, reply)
{
	const { id } = request.params;
	try {
		const user = UserService.getUserById(id);
		if (!user) {
			return reply.code(404).send({ error: 'User not found' });
		}
		const defaultImagePath = path.join(__dirname, "../../../uploads/default_profile.png");
		if (user.image_url === defaultImagePath) {
			return reply.code(400).send({ error: 'Cannot delete default image' });
		}
		if (user.image_url && fs.existsSync(user.image_url)) {
			fs.unlinkSync(user.image_url);
		}
		UserService.updateUserImage(id, defaultImagePath);
		return reply.code(204).send({ message: 'Image deleted successfully', image_url: defaultImagePath });
	} catch (err) {
		console.error('Unexpected error deleting user image:', err);
		return reply.code(500).send({ error: 'internal error' });
	}
}

module.exports = {getMain, postUser, getAllUsers, getUserById, deleteUser, loginUser, updateUserImage, getUserImage, deleteUserImage};
