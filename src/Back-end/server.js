const fastify = require ("fastify")({logger: false});
const jwt = require('@fastify/jwt');
const multipart = require('@fastify/multipart');
const routes = require("./routes/userRoutes");
const dotenv = require('dotenv');
dotenv.config({ path: '../../.env' });

fastify.register(multipart, {
  attachFieldsToBody: false,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB limit
  }
});

fastify.register(jwt, {
	secret: process.env.JWT_SECRET || 'lb3ab3'
});


fastify.decorate("authenticate", async (req, reply) => {
	try {

    await req.jwtVerify(); // ✅ decode & verify token
    if (req.params && req.params.id && parseInt(req.params.id) !== req.user.id) {
      return reply.code(403).send({ error: "Forbidden: You can't access this resource" });
    }
	} catch (err) {
    if (err.message === "Authorization token expired") {
      return reply.code(401).send({ error: "Token expired, please login again" });
    }
		reply.code(401).send({ error: "Unauthorized" });
	}
});

fastify.register (routes);

fastify.listen ({port: 3000}, (err, address) => {
	if (err) throw err;
	console.log (`Server running on ${address}`);
});

