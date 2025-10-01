const UserService = require ("../services/UserService");
const fs = require ("fs");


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
	// TODO: hash password before storing; placeholder uses raw password
	try {
		const user = UserService.creatUser (username, password);
		return reply.code(201).send(user);
	} catch (err) {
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

async function getUserById (request, reply)
{
		const { id } = request.params;
		const res = UserService.getUserById(id);
		if (!res) {
			return reply.code(404).send({ error: 'User not found' });
		}
		return reply.send(res);
}

module.exports = {getMain, postUser, getAllUsers, getUserById};
