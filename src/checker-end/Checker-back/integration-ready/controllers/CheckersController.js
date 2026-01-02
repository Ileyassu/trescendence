const CheckersService = require("../services/CheckersService");
const { validateMatchId, validateUserId } = require("../utils/validation");
const { ValidationError, NotFoundError } = require("../utils/errorHandler");
const time = require("../utils/time");

const green = '\x1b[32m';
const reset = '\x1b[0m';
const bold = '\x1b[1m';

async function createMatch(request, reply) {
	const player1Id = request.body.player1Id;
	const player2Id = request.body.player2Id;
	const variant = request.body.variant || 'american';
	const gameTimer = request.body.gameTimer || 0;

	if (!player1Id || !player2Id)
		throw ValidationError("player1Id and player2Id are required");

	// Validate variant
	const validVariants = ['american', 'international', 'turkish'];
	if (!validVariants.includes(variant)) {
		throw ValidationError("Variant must be 'american', 'international', or 'turkish'");
	}

	// Validate both player IDs (must be numbers)
	const player1Validation = validateUserId(player1Id, 'player1Id');
	if (!player1Validation.valid)
		throw ValidationError(player1Validation.error);

	const player2Validation = validateUserId(player2Id, 'player2Id');
	if (!player2Validation.valid)
		throw ValidationError(player2Validation.error);

	// Prevent match with yourself
	if (player1Validation.value === player2Validation.value) {
		throw ValidationError("Cannot create match with yourself");
	}

	const match = await CheckersService.createMatch(player1Validation.value, player2Validation.value, variant, gameTimer);
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}Checkers match created - Match ID: ${match.id}, Variant: ${variant}, Timer: ${gameTimer}min, Player1: ${player1Validation.value}, Player2: ${player2Validation.value}${reset}`);
	return reply.code(201).send({ match: match });
}

async function getMatchById(request, reply) {
	const { id } = request.params;

	if (!id)
		throw ValidationError("Match ID is required");

	// Validate match ID (must be a positive integer)
	const validation = validateMatchId(id);
	if (!validation.valid)
		throw ValidationError(validation.error);

	const res = await CheckersService.getMatchById(validation.value);
	if (!res)
		throw NotFoundError("Match not found");
	return reply.code(200).send({ match: res });
}

async function updateMatchWinner(request, reply) {
	const { id } = request.params;
	const winnerId = request.body.winnerId;

	if (!id || winnerId === undefined)
		throw ValidationError("Match ID and winnerId are required");

	// Validate match ID
	const matchIdValidation = validateMatchId(id);
	if (!matchIdValidation.valid)
		throw ValidationError(matchIdValidation.error);

	// Validate winner ID
	const winnerValidation = validateUserId(winnerId, 'winnerId');
	if (!winnerValidation.valid)
		throw ValidationError(winnerValidation.error);

	try {
		const updatedMatch = await CheckersService.updateMatchWinner(
			matchIdValidation.value,
			winnerValidation.value
		);
		console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}Checkers match winner updated - Match ID: ${matchIdValidation.value}, Winner: ${updatedMatch.winner_id}${reset}`);
		return reply.code(200).send({ match: updatedMatch });
	} catch (err) {
		if (err.code === 'MATCH_NOT_FOUND')
			throw NotFoundError('Match not found');
		if (err.code === 'INVALID_WINNER')
			throw ValidationError(err.message);
		throw err;
	}
}

async function deleteMatch(request, reply) {
	const { id } = request.params;
	if (!id)
		throw ValidationError("Match ID is required");

	await CheckersService.deleteMatch(id);
	console.log(`${time()} ${green}${bold}[INFO]${reset} ${bold}Checkers match deleted - Match ID: ${id}${reset}`);
	return reply.code(204).send();
}

async function getAllMatchesByUserId(request, reply) {
	const { userId } = request.params;

	if (!userId)
		throw ValidationError("User ID is required");

	// Validate user ID
	const validation = validateUserId(userId, 'User ID');
	if (!validation.valid)
		throw ValidationError(validation.error);

	const matches = await CheckersService.getAllMatchesByUserId(validation.value);
	return reply.code(200).send({ matches: matches });
}

module.exports = { createMatch, getMatchById, updateMatchWinner, deleteMatch, getAllMatchesByUserId };
