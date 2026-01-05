const time = require('./time');
const red = '\x1b[31m';
const reset = '\x1b[0m';
const bold = '\x1b[1m';

function createError(message, statusCode) {
	const error = new Error(message);
	error.statusCode = statusCode;
	console.log(`${time()} ${red}${bold}[ERROR] ${message}${reset}`);
	return error;
}

function ValidationError(message) {
	return createError(message, 400);
}

function AuthenticationError(message) {
	return createError(message, 401);
}

function ForbiddenError(message) {
	return createError(message, 403);
}

function NotFoundError(message) {
	return createError(message, 404);
}

function ConflictError(message) {
	return createError(message, 409);
}

function globalErrorHandler(error, request, reply) {
	

	
	if (error.validation) {
		return reply.code(400).send({
			success: false,
			error: 'Validation failed',
			details: error.validation
		});
	}

	
	if (error.name === 'JsonWebTokenError') {
		return reply.code(401).send({
			success: false,
			error: 'Invalid token'
		});
	}

	if (error.name === 'TokenExpiredError') {
		return reply.code(401).send({
			success: false,
			error: 'Token expired'
		});
	}

	
	if (error.code === 'FST_REQ_FILE_TOO_LARGE') {
		return reply.code(400).send({
			success: false,
			error: 'File too large'
		});
	}

	
	if (error.statusCode === 429) {
		return reply.code(429).send({
			success: false,
			error: 'Too many requests, please try again later'
		});
	}

	
	const statusCode = error.statusCode || 500;
	return reply.code(statusCode).send({
		success: false,
		error: error.message || 'Internal server error'
	});
}

module.exports = {
	globalErrorHandler,
	ValidationError,
	AuthenticationError,
	ForbiddenError,
	NotFoundError,
	ConflictError
};
