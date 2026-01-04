#!/usr/bin/env node

/**
 * Reset Game History Script
 * This script removes all game matches and resets all player statistics to 0
 */

const DataBase = require("better-sqlite3");

// Connect to database
const db = new DataBase("/db/app.db");

console.log("🧹 Starting game history reset...\n");

try {
  // Start transaction for atomic operations
  db.prepare("BEGIN").run();

  // Delete all match history
  console.log("📊 Deleting match records...");
  const deletedPong = db.prepare("DELETE FROM pong_matches").run();
  console.log(`   ✓ Deleted ${deletedPong.changes} pong matches`);

  const deletedCheckers = db.prepare("DELETE FROM checkers_matches").run();
  console.log(`   ✓ Deleted ${deletedCheckers.changes} checkers matches`);

  const deletedTournamentMatches = db
    .prepare("DELETE FROM tournament_matches")
    .run();
  console.log(
    `   ✓ Deleted ${deletedTournamentMatches.changes} tournament matches`
  );

  const deletedParticipants = db
    .prepare("DELETE FROM tournament_participants")
    .run();
  console.log(
    `   ✓ Deleted ${deletedParticipants.changes} tournament participants`
  );

  const deletedTournaments = db.prepare("DELETE FROM tournaments").run();
  console.log(`   ✓ Deleted ${deletedTournaments.changes} tournaments`);

  // Reset all user game statistics
  console.log("\n👥 Resetting user statistics...");
  const resetStats = db
    .prepare(
      `
    UPDATE users SET 
      pong_matches_played = 0,
      pong_matches_won = 0,
      scores_count = 0,
      tournament_wins = 0,
      checkers_matches_played = 0,
      checkers_matches_won = 0
  `
    )
    .run();
  console.log(`   ✓ Reset statistics for ${resetStats.changes} users`);

  // Commit transaction
  db.prepare("COMMIT").run();

  // Verify the reset
  console.log("\n🔍 Verifying reset...");

  const usersWithStats = db
    .prepare(
      `
    SELECT COUNT(*) as count FROM users WHERE 
      pong_matches_played > 0 OR 
      pong_matches_won > 0 OR 
      scores_count > 0 OR 
      tournament_wins > 0 OR
      checkers_matches_played > 0 OR
      checkers_matches_won > 0
  `
    )
    .get();
  console.log(`   Users with non-zero stats: ${usersWithStats.count}`);

  const pongCount = db
    .prepare("SELECT COUNT(*) as count FROM pong_matches")
    .get();
  console.log(`   Remaining pong matches: ${pongCount.count}`);

  const checkersCount = db
    .prepare("SELECT COUNT(*) as count FROM checkers_matches")
    .get();
  console.log(`   Remaining checkers matches: ${checkersCount.count}`);

  const tournamentsCount = db
    .prepare("SELECT COUNT(*) as count FROM tournaments")
    .get();
  console.log(`   Remaining tournaments: ${tournamentsCount.count}`);

  console.log("\n✅ Reset complete! All game history has been cleared.\n");
} catch (error) {
  // Rollback on error
  db.prepare("ROLLBACK").run();
  console.error("\n❌ Error during reset:", error.message);
  process.exit(1);
} finally {
  db.close();
}
