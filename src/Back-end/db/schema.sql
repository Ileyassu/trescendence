CREATE TABLE IF NOT EXISTS users (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	username TEXT NOT NULL UNIQUE,
	email TEXT NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	bio TEXT DEFAULT NULL,
	github TEXT DEFAULT NULL,
	linkedin TEXT DEFAULT NULL,
	instagram TEXT DEFAULT NULL,
	two_factor_enabled BOOLEAN DEFAULT 0,
	two_factor_secret TEXT DEFAULT NULL,
	image_url TEXT NOT NULL,
	pong_matches_played INTEGER DEFAULT 0,
	pong_matches_won INTEGER DEFAULT 0,
	scores_count INTEGER DEFAULT 0,
	checkers_matches_played INTEGER DEFAULT 0,
	checkers_matches_won INTEGER DEFAULT 0,
	tournament_wins INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS followers (
	follower_id INTEGER NOT NULL,
	followed_id INTEGER NOT NULL,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (follower_id, followed_id),
	FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY (followed_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS block (
	blocker_id INTEGER NOT NULL,
	blocked_id INTEGER NOT NULL,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (blocker_id, blocked_id),
	FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS pong_matches (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	player1_id INTEGER NOT NULL,
	player2_id INTEGER NOT NULL,
	player1_score INTEGER DEFAULT 0,
	player2_score INTEGER DEFAULT 0,
	winner_id INTEGER,
	time DATETIME DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (player1_id) REFERENCES users(id),
	FOREIGN KEY (player2_id) REFERENCES users(id),
	FOREIGN KEY (winner_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS checkers_matches (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	player1_id INTEGER NOT NULL,
	player2_id INTEGER NOT NULL,
	winner_id INTEGER,
	variant TEXT DEFAULT 'american',
	game_timer INTEGER DEFAULT 0,
	time DATETIME DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (player1_id) REFERENCES users(id),
	FOREIGN KEY (player2_id) REFERENCES users(id),
	FOREIGN KEY (winner_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS chats (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	user1_id INTEGER NOT NULL,
	user2_id INTEGER NOT NULL,
	FOREIGN KEY(user1_id) REFERENCES users(id),
	FOREIGN KEY(user2_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS messages (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	chat_id INTEGER NOT NULL,
	sender_id INTEGER NOT NULL,
	receiver_id INTEGER NOT NULL,
	message_content TEXT NOT NULL,
	time DATETIME DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY(chat_id) REFERENCES chats(id),
	FOREIGN KEY(sender_id) REFERENCES users(id),
	FOREIGN KEY(receiver_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS notifications (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	user_id INTEGER NOT NULL,
	type TEXT NOT NULL,
	sender_id INTEGER,
	content TEXT NOT NULL,
	metadata TEXT,
	is_read BOOLEAN DEFAULT 0,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY(sender_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);

-- Tournament system tables
CREATE TABLE IF NOT EXISTS tournaments (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	creator_id INTEGER NOT NULL,
	max_participants INTEGER NOT NULL DEFAULT 8,
	current_participants INTEGER DEFAULT 0,
	status TEXT NOT NULL DEFAULT 'registration',  -- registration, in_progress, completed, cancelled
	current_round INTEGER DEFAULT 0,
	total_rounds INTEGER DEFAULT 0,
	prize TEXT DEFAULT NULL,
	description TEXT DEFAULT NULL,
	start_date DATETIME NOT NULL,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	completed_at DATETIME DEFAULT NULL,
	winner_id INTEGER DEFAULT NULL,
	FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY (winner_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS tournament_participants (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	tournament_id INTEGER NOT NULL,
	user_id INTEGER NOT NULL,
	seed INTEGER DEFAULT NULL,  -- Seeding position for bracket
	eliminated BOOLEAN DEFAULT 0,
	eliminated_round INTEGER DEFAULT NULL,
	joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	UNIQUE(tournament_id, user_id),
	FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tournament_matches (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	tournament_id INTEGER NOT NULL,
	round INTEGER NOT NULL,
	match_position INTEGER NOT NULL,  -- Position in the bracket for this round
	player1_id INTEGER DEFAULT NULL,
	player2_id INTEGER DEFAULT NULL,
	player1_score INTEGER DEFAULT 0,
	player2_score INTEGER DEFAULT 0,
	winner_id INTEGER DEFAULT NULL,
	status TEXT NOT NULL DEFAULT 'pending',  -- pending, in_progress, completed
	scheduled_time DATETIME DEFAULT NULL,
	completed_at DATETIME DEFAULT NULL,
	next_match_id INTEGER DEFAULT NULL,  -- Links to the next round match
	FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
	FOREIGN KEY (player1_id) REFERENCES users(id) ON DELETE SET NULL,
	FOREIGN KEY (player2_id) REFERENCES users(id) ON DELETE SET NULL,
	FOREIGN KEY (winner_id) REFERENCES users(id) ON DELETE SET NULL,
	FOREIGN KEY (next_match_id) REFERENCES tournament_matches(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_tournaments_status ON tournaments(status);
CREATE INDEX IF NOT EXISTS idx_tournaments_creator ON tournaments(creator_id);
CREATE INDEX IF NOT EXISTS idx_tournament_participants_tournament ON tournament_participants(tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_participants_user ON tournament_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_tournament_matches_tournament ON tournament_matches(tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_matches_status ON tournament_matches(status);
