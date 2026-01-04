-- Reset all game history data
-- This script removes all game matches and resets all player statistics to 0

-- Delete all match history
DELETE FROM pong_matches;
DELETE FROM checkers_matches;
DELETE FROM tournament_matches;
DELETE FROM tournament_participants;
DELETE FROM tournaments;

-- Reset all user game statistics to 0
UPDATE users SET 
  pong_matches_played = 0,
  pong_matches_won = 0,
  scores_count = 0,
  tournament_wins = 0,
  checkers_matches_played = 0,
  checkers_matches_won = 0;

-- Verify the reset
SELECT 'Users with non-zero stats:' as status;
SELECT COUNT(*) as count FROM users WHERE 
  pong_matches_played > 0 OR 
  pong_matches_won > 0 OR 
  scores_count > 0 OR 
  tournament_wins > 0 OR
  checkers_matches_played > 0 OR
  checkers_matches_won > 0;

SELECT 'Remaining pong matches:' as status;
SELECT COUNT(*) as count FROM pong_matches;

SELECT 'Remaining checkers matches:' as status;
SELECT COUNT(*) as count FROM checkers_matches;

SELECT 'Remaining tournaments:' as status;
SELECT COUNT(*) as count FROM tournaments;

SELECT 'Reset complete!' as status;
