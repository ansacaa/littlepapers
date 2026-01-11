import { createClient } from "@libsql/client";

export const db = createClient({
  url: process.env.DATABASE_URL || "file:local.db",
});

export async function initDatabase() {
  // Create games table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS games (
      id TEXT PRIMARY KEY,
      join_code TEXT UNIQUE NOT NULL,
      characters_per_player INTEGER NOT NULL,
      turn_duration INTEGER NOT NULL,
      status TEXT NOT NULL,
      current_turn_index INTEGER DEFAULT 0,
      current_round INTEGER DEFAULT 1,
      created_at INTEGER NOT NULL,
      started_at INTEGER,
      admin_player_id TEXT,
      rounds INTEGER DEFAULT 3
    )
  `);

  // Create players table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS players (
      id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      is_admin INTEGER NOT NULL DEFAULT 0,
      team_number INTEGER,
      turn_order INTEGER,
      characters_submitted INTEGER NOT NULL DEFAULT 0,
      joined_at INTEGER NOT NULL,
      FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
    )
  `);

  // Create characters table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      player_id TEXT NOT NULL,
      character_text TEXT NOT NULL,
      is_played INTEGER NOT NULL DEFAULT 0,
      guessed_by_player_id TEXT,
      guessed_by_team INTEGER,
      guessed_at_turn INTEGER,
      round_played INTEGER,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
      FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
    )
  `);

  // Create turn_history table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS turn_history (
      id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      round_number INTEGER NOT NULL,
      turn_index INTEGER NOT NULL,
      player_id TEXT NOT NULL,
      team_number INTEGER NOT NULL,
      points_earned INTEGER NOT NULL DEFAULT 0,
      started_at INTEGER,
      completed_at INTEGER,
      FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
      FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
    )
  `);

  // Create team_scores table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS team_scores (
      id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      team_number INTEGER NOT NULL,
      total_score INTEGER NOT NULL DEFAULT 0,
      round INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
      UNIQUE(game_id, team_number, round)
    )
  `);

  // Create guesses table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS guesses (
      id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      character_id TEXT NOT NULL,
      round_number INTEGER NOT NULL,
      guessed_by_player_id TEXT,
      guessed_by_team INTEGER,
      guessed_at_turn INTEGER,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
      FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
    )
  `);

  console.log("Database initialized successfully");
}
