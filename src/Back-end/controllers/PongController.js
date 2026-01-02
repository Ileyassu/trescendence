const PongService = require("../services/PongService");
const {
  validateMatchId,
  validateScore,
  validateUserId,
} = require("../utils/validation");
const { ValidationError, NotFoundError } = require("../utils/errorHandler");
const time = require("../utils/time");

const green = "\x1b[32m";
const reset = "\x1b[0m";
const bold = "\x1b[1m";

async function createMatch(request, reply) {
  const player1Id = request.body.player1Id;
  const player2Id = request.body.player2Id;

  if (!player1Id || !player2Id)
    throw ValidationError("player1Id and player2Id are required");

  // Validate both player IDs (must be numbers)
  const player1Validation = validateUserId(player1Id, "player1Id");
  if (!player1Validation.valid) throw ValidationError(player1Validation.error);

  const player2Validation = validateUserId(player2Id, "player2Id");
  if (!player2Validation.valid) throw ValidationError(player2Validation.error);

  // Allow same user for local/AI games (they will be recorded as practice matches)
  // if (player1Validation.value === player2Validation.value) {
  // 	throw ValidationError("Cannot create match with yourself");
  // }

  const match = await PongService.createMatch(
    player1Validation.value,
    player2Validation.value
  );
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}Match created - Match ID: ${
      match.id
    }, Player1: ${player1Validation.value}, Player2: ${
      player2Validation.value
    }${reset}`
  );
  return reply.code(201).send({ match: match });
}

async function getMatchById(request, reply) {
  const { id } = request.params;

  if (!id) throw ValidationError("Match ID is required");

  // Validate match ID (must be a positive integer)
  const validation = validateMatchId(id);
  if (!validation.valid) throw ValidationError(validation.error);

  const res = await PongService.getMatchById(validation.value);
  if (!res) throw NotFoundError("Match not found");
  return reply.code(200).send({ match: res });
}

async function updateMatchScore(request, reply) {
  const { id } = request.params;
  const player1Score = request.body.player1Score;
  const player2Score = request.body.player2Score;

  if (!id || player1Score === undefined || player2Score === undefined)
    throw ValidationError(
      "Match ID, player1Score and player2Score are required"
    );

  // Validate match ID
  const matchIdValidation = validateMatchId(id);
  if (!matchIdValidation.valid) throw ValidationError(matchIdValidation.error);

  // Validate scores (must be integers >= 0)
  const score1Validation = validateScore(player1Score, "player1Score");
  if (!score1Validation.valid) throw ValidationError(score1Validation.error);

  const score2Validation = validateScore(player2Score, "player2Score");
  if (!score2Validation.valid) throw ValidationError(score2Validation.error);

  try {
    const updatedMatch = await PongService.updateMatchScore(
      matchIdValidation.value,
      score1Validation.value,
      score2Validation.value
    );
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}Match score updated - Match ID: ${
        matchIdValidation.value
      }, Score: ${score1Validation.value}-${score2Validation.value}, Winner: ${
        updatedMatch.winner_id
      }${reset}`
    );
    return reply.code(200).send({ match: updatedMatch });
  } catch (err) {
    if (err.code === "MATCH_NOT_FOUND") throw NotFoundError("Match not found");
    throw err;
  }
}

async function deleteMatch(request, reply) {
  const { id } = request.params;
  if (!id) throw ValidationError("Match ID is required");

  await PongService.deleteMatch(id);
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}Match deleted - Match ID: ${id}${reset}`
  );
  return reply.code(204).send();
}

async function getAllpong_matchesByUserId(request, reply) {
  const { userId } = request.params;

  if (!userId) throw ValidationError("User ID is required");

  // Validate user ID
  const validation = validateUserId(userId, "User ID");
  if (!validation.valid) throw ValidationError(validation.error);

  const pong_matches = await PongService.getAllpong_matchesByUserId(
    validation.value
  );
  return reply.code(200).send({ pong_matches: pong_matches });
}

module.exports = {
  createMatch,
  getMatchById,
  updateMatchScore,
  deleteMatch,
  getAllpong_matchesByUserId,
};
