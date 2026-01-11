import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

async function initDatabase() {
  console.log("Initializing database...");

  const pool = new Pool({
    user: process.env.POSTGRES_USER,
    database: process.env.POSTGRES_DB,
    password: process.env.POSTGRES_PASSWORD,
    port: Number(process.env.POSTGRES_PORT),
    host: process.env.POSTGRES_HOST,
    ssl: process.env.DEBUG !== "TRUE",
  });

  // Create games table
  // Note: Postgres uses SERIAL for auto-increment usually, but here we use TEXT IDs so it's fine.
  // We need to check if we need to adjust types. SQLite INTEGER is often used for timestamps/booleans.
  // Postgres has dedicated TIMESTAMP and BOOLEAN types, but libraries often map effectively.
  // For compatibility with the existing query structures (args: [...]), we'll stick to mostly standard SQL.
  // However, LibSQL/SQLite code uses INTEGER for boolean (1/0). Postgres STRICTLY does not auto-cast 1/0 to boolean in all cases,
  // but if the column is INTEGER it's fine.
  // We will keep columns as defined in the original `lib/db.ts` (which I read previously) but adapt slightly for Postgres if needed.
  // The original definitions were:
  // created_at INTEGER (Unix timestamp) - BIGINT in Postgres is safer for timestamps if using numbers.
  // is_admin INTEGER (0/1) - SMALLINT or INTEGER.

  try {
    // Create games table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        join_code TEXT UNIQUE NOT NULL,
        characters_per_player INTEGER NOT NULL,
        turn_duration INTEGER NOT NULL,
        status TEXT NOT NULL,
        current_turn_index INTEGER DEFAULT 0,
        current_round INTEGER DEFAULT 1,
        created_at BIGINT NOT NULL,
        started_at BIGINT,
        admin_player_id TEXT,
        rounds INTEGER DEFAULT 3
      )
    `);

    // Create players table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY,
        game_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        is_admin INTEGER NOT NULL DEFAULT 0,
        team_number INTEGER,
        turn_order INTEGER,
        characters_submitted INTEGER NOT NULL DEFAULT 0,
        joined_at BIGINT NOT NULL,
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
      )
    `);

    // Create characters table
    await pool.query(`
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
        created_at BIGINT NOT NULL,
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
        FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
      )
    `);

    // Create turn_history table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS turn_history (
        id TEXT PRIMARY KEY,
        game_id TEXT NOT NULL,
        round_number INTEGER NOT NULL,
        turn_index INTEGER NOT NULL,
        player_id TEXT NOT NULL,
        team_number INTEGER NOT NULL,
        points_earned INTEGER NOT NULL DEFAULT 0,
        started_at BIGINT,
        completed_at BIGINT,
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
        FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
      )
    `);

    // Create team_scores table
    await pool.query(`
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
    await pool.query(`
      CREATE TABLE IF NOT EXISTS guesses (
        id TEXT PRIMARY KEY,
        game_id TEXT NOT NULL,
        character_id TEXT NOT NULL,
        round_number INTEGER NOT NULL,
        guessed_by_player_id TEXT,
        guessed_by_team INTEGER,
        guessed_at_turn INTEGER,
        created_at BIGINT NOT NULL,
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
        FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
      )
    `);

    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Failed to initialize database:", error);
    process.exit(1);
  }
}

initDatabase();
