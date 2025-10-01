const hash = require ("bcrypt")

function hashPassword (password)
{
	return (hash.hashSync(password, 10));
}

function comparePassword (password, hashedPassword)
{
	return (hash.compareSync(password, hashedPassword));
}

module.exports = { hashPassword, comparePassword };
