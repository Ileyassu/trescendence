const fastify = require ("fastify")({logger: false});
const fs = require ("fs");
const routes = require("./routes/userRoutes");



fastify.register (routes);

fastify.listen ({port: 3000}, (err, address) => {
	if (err) throw err;
	console.log (`Server running on ${address}`);
});
