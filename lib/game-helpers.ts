import { db } from "./db";
import { nanoid } from "nanoid";
import type {
  Game,
  Player,
  Character,
  TeamScore,
  TurnHistory,
  GameState,
  Guess,
} from "./types";

// Generate a unique 6-character join code
export function generateJoinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Exclude similar looking characters
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Create a new game
export async function createGame(
  charactersPerPlayer: number,
  turnDuration: number,
  rounds: number = 3
): Promise<{ game: Game; adminPlayerId: string }> {
  const gameId = nanoid();
  const joinCode = generateJoinCode();
  const adminPlayerId = nanoid();
  const now = Date.now();

  await db.execute({
    sql: `INSERT INTO games (id, join_code, characters_per_player, turn_duration, status, created_at, admin_player_id, rounds)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      gameId,
      joinCode,
      charactersPerPlayer,
      turnDuration,
      "waiting_for_players",
      now,
      adminPlayerId,
      rounds,
    ],
  });

  const game: Game = {
    id: gameId,
    join_code: joinCode,
    characters_per_player: charactersPerPlayer,
    turn_duration: turnDuration,
    status: "waiting_for_players",
    current_turn_index: 0,
    current_round: 1,
    created_at: now,
    admin_player_id: adminPlayerId,
    rounds,
  };

  return { game, adminPlayerId };
}

// Get game by join code
export async function getGameByJoinCode(
  joinCode: string
): Promise<Game | null> {
  const result = await db.execute({
    sql: "SELECT * FROM games WHERE join_code = ?",
    args: [joinCode],
  });

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id as string,
    join_code: row.join_code as string,
    characters_per_player: row.characters_per_player as number,
    turn_duration: row.turn_duration as number,
    status: row.status as any,
    current_turn_index: row.current_turn_index as number,
    current_round: row.current_round as number,
    created_at: row.created_at as number,
    started_at: row.started_at as number | undefined,
    admin_player_id: row.admin_player_id as string | undefined,
    rounds: (row.rounds as number) || 3,
  };
}

// Get game by ID
export async function getGameById(gameId: string): Promise<Game | null> {
  const result = await db.execute({
    sql: "SELECT * FROM games WHERE id = ?",
    args: [gameId],
  });

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id as string,
    join_code: row.join_code as string,
    characters_per_player: row.characters_per_player as number,
    turn_duration: row.turn_duration as number,
    status: row.status as any,
    current_turn_index: row.current_turn_index as number,
    current_round: row.current_round as number,
    created_at: row.created_at as number,
    started_at: row.started_at as number | undefined,
    admin_player_id: row.admin_player_id as string | undefined,
    rounds: (row.rounds as number) || 3,
  };
}

// Add player to game
export async function addPlayer(
  gameId: string,
  displayName: string,
  isAdmin: boolean = false,
  adminPlayerId?: string
): Promise<Player> {
  const playerId = isAdmin ? adminPlayerId : nanoid();
  const now = Date.now();

  if (!playerId) {
    throw new Error("Player ID is required");
  }

  await db.execute({
    sql: `INSERT INTO players (id, game_id, display_name, is_admin, joined_at)
          VALUES (?, ?, ?, ?, ?)`,
    args: [playerId, gameId, displayName, isAdmin ? 1 : 0, now],
  });

  return {
    id: playerId,
    game_id: gameId,
    display_name: displayName,
    is_admin: isAdmin,
    characters_submitted: 0,
    joined_at: now,
  };
}

// Get players for a game
export async function getPlayers(gameId: string): Promise<Player[]> {
  const result = await db.execute({
    sql: "SELECT * FROM players WHERE game_id = ? ORDER BY turn_order, joined_at",
    args: [gameId],
  });

  return result.rows.map((row) => ({
    id: row.id as string,
    game_id: row.game_id as string,
    display_name: row.display_name as string,
    is_admin: row.is_admin === 1,
    team_number: row.team_number as number | undefined,
    turn_order: row.turn_order as number | undefined,
    characters_submitted: row.characters_submitted as number,
    joined_at: row.joined_at as number,
  }));
}

// Add character
export async function addCharacter(
  gameId: string,
  player: Player,
  characterText: string
): Promise<Character> {
  const characterId = nanoid();
  const now = Date.now();

  await db.execute({
    sql: `INSERT INTO characters (id, game_id, player_id, character_text, created_at)
          VALUES (?, ?, ?, ?, ?)`,
    args: [characterId, gameId, player.id, characterText, now],
  });

  // Update player's character count
  await db.execute({
    sql: "UPDATE players SET characters_submitted = characters_submitted + 1 WHERE id = ?",
    args: [player.id],
  });

  player.characters_submitted++;

  return {
    id: characterId,
    game_id: gameId,
    player_id: player.id,
    character_text: characterText,
    is_played: false,
    created_at: now,
  };
}

// Get characters for a game
export async function getCharacters(gameId: string): Promise<Character[]> {
  const result = await db.execute({
    sql: "SELECT * FROM characters WHERE game_id = ?",
    args: [gameId],
  });

  return result.rows.map((row) => ({
    id: row.id as string,
    game_id: row.game_id as string,
    player_id: row.player_id as string,
    character_text: row.character_text as string,
    is_played: row.is_played === 1,
    guessed_by_player_id: row.guessed_by_player_id as string | undefined,
    guessed_by_team: row.guessed_by_team as number | undefined,
    guessed_at_turn: row.guessed_at_turn as number | undefined,
    round_played: row.round_played as number | undefined,
    created_at: row.created_at as number,
  }));
}

// Assign teams and turn order
export async function assignTeamsAndTurns(gameId: string): Promise<void> {
  const players = await getPlayers(gameId);

  // Shuffle players
  const shuffled = [...players].sort(() => Math.random() - 0.5);

  // Divide into two teams
  const team1Size = Math.ceil(shuffled.length / 2);
  const team1 = shuffled.slice(0, team1Size);
  const team2 = shuffled.slice(team1Size);

  // Create alternating turn order
  const turnOrder: { playerId: string; teamNumber: number }[] = [];
  const maxLength = Math.max(team1.length, team2.length);

  for (let i = 0; i < maxLength; i++) {
    if (i < team1.length) {
      turnOrder.push({ playerId: team1[i].id, teamNumber: 1 });
    }
    if (i < team2.length) {
      turnOrder.push({ playerId: team2[i].id, teamNumber: 2 });
    }
  }

  // Update players with team and turn order
  for (let i = 0; i < turnOrder.length; i++) {
    await db.execute({
      sql: "UPDATE players SET team_number = ?, turn_order = ? WHERE id = ?",
      args: [turnOrder[i].teamNumber, i, turnOrder[i].playerId],
    });
  }

  // Initialize team scores
  await db.execute({
    sql: "INSERT OR REPLACE INTO team_scores (id, game_id, team_number, total_score) VALUES (?, ?, ?, ?)",
    args: [nanoid(), gameId, 1, 0],
  });
  await db.execute({
    sql: "INSERT OR REPLACE INTO team_scores (id, game_id, team_number, total_score) VALUES (?, ?, ?, ?)",
    args: [nanoid(), gameId, 2, 0],
  });

  // Update game status
  await db.execute({
    sql: "UPDATE games SET status = ?, started_at = ? WHERE id = ?",
    args: ["in_progress", Date.now(), gameId],
  });
}

// Get unplayed characters
export async function getUnplayedCharacters(
  gameId: string
): Promise<Character[]> {
  const result = await db.execute({
    sql: "SELECT * FROM characters WHERE game_id = ? AND is_played = 0",
    args: [gameId],
  });

  return result.rows.map((row) => ({
    id: row.id as string,
    game_id: row.game_id as string,
    player_id: row.player_id as string,
    character_text: row.character_text as string,
    is_played: row.is_played === 1,
    guessed_by_player_id: row.guessed_by_player_id as string | undefined,
    guessed_by_team: row.guessed_by_team as number | undefined,
    guessed_at_turn: row.guessed_at_turn as number | undefined,
    round_played: row.round_played as number | undefined,
    created_at: row.created_at as number,
  }));
}

export const getRandomCharacter = async (gameId: string) => {
  const unplayedCharacters = await getUnplayedCharacters(gameId);
  if (unplayedCharacters.length === 0) {
    return null;
  }
  // Get random character
  const randomIndex = Math.floor(
    Math.random() * unplayedCharacters.length
  );
  const character = unplayedCharacters[randomIndex];
  return character;
}

// Mark character as guessed
export async function markCharacterGuessed(
  gameId: string,
  characterId: string,
  playerId: string,
  teamNumber: number,
  turnIndex: number,
  roundNumber: number
): Promise<void> {
  await db.execute({
    sql: `UPDATE characters
          SET is_played = 1, guessed_by_player_id = ?, guessed_by_team = ?,
              guessed_at_turn = ?, round_played = ?
          WHERE id = ?`,
    args: [playerId, teamNumber, turnIndex, roundNumber, characterId],
  });

  // Record guess in history
  await db.execute({
    sql: `INSERT INTO guesses (id, game_id, character_id, round_number, guessed_by_player_id, guessed_by_team, guessed_at_turn, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      nanoid(),
      gameId,
      characterId,
      roundNumber,
      playerId,
      teamNumber,
      turnIndex,
      Date.now(),
    ],
  });
}

// Update team score
export async function updateTeamScore(
  gameId: string,
  teamNumber: number,
  points: number,
  roundNumber: number
): Promise<void> {
  await db.execute({
    sql: "UPDATE team_scores SET total_score = total_score + ? WHERE game_id = ? AND team_number = ? AND round = ?",
    args: [points, gameId, teamNumber, roundNumber],
  });
}

// Get team scores
export async function getRoundTeamScores(gameId: string, roundNumber: number): Promise<TeamScore[]> {
  const result = await db.execute({
    sql: "SELECT * FROM team_scores WHERE game_id = ? AND round = ? ORDER BY team_number",
    args: [gameId, roundNumber],
  });

  return result.rows.map((row) => ({
    id: row.id as string,
    game_id: row.game_id as string,
    team_number: row.team_number as number,
    total_score: row.total_score as number,
  }));
}

export async function getGlobalTeamScores(gameId: string): Promise<TeamScore[]> {
  const result = await db.execute({
    sql: "SELECT team_number, SUM(total_score) as total_score FROM team_scores WHERE game_id = ? GROUP BY team_number ORDER BY team_number",
    args: [gameId],
  });

  return result.rows.map((row) => ({
    id: `team_${row.team_number}_score`,
    game_id: gameId,
    team_number: row.team_number as number,
    total_score: row.total_score as number,
  }));
}

// Update game status
export async function updateGameStatus(
  gameId: string,
  status: string
): Promise<void> {
  await db.execute({
    sql: "UPDATE games SET status = ? WHERE id = ?",
    args: [status, gameId],
  });
}

// Start next round
export async function startNextRound(gameId: string): Promise<void> {
  const game = await getGameById(gameId);
  if (!game) throw new Error("Game not found");

  const players = await getPlayers(gameId);
  const playersWithTurns = players.filter((p) => p.turn_order !== undefined);
  const nextTurnIndex = (game.current_turn_index + 1) % playersWithTurns.length;

  // Increment round number
  const nextRound = game.current_round + 1;

  await db.execute({
    sql: "UPDATE games SET current_round = ?, current_turn_index = ?, status = 'in_progress' WHERE id = ?",
    args: [nextRound, nextTurnIndex, gameId],
  });

  // Initialize team scores
  await db.execute({
    sql: "INSERT OR REPLACE INTO team_scores (id, game_id, team_number, total_score, round) VALUES (?, ?, ?, ?, ?)",
    args: [nanoid(), gameId, 1, 0, nextRound],
  });
  await db.execute({
    sql: "INSERT OR REPLACE INTO team_scores (id, game_id, team_number, total_score, round) VALUES (?, ?, ?, ?, ?)",
    args: [nanoid(), gameId, 2, 0, nextRound],
  });

  // Reset characters for next round
  await db.execute({
    sql: `UPDATE characters 
          SET is_played = 0, 
              guessed_by_player_id = NULL, 
              guessed_by_team = NULL, 
              guessed_at_turn = NULL, 
              round_played = NULL 
          WHERE game_id = ?`,
    args: [gameId],
  });
}

// Get guesses for a game
export async function getGuesses(gameId: string): Promise<Guess[]> {
  const result = await db.execute({
    sql: "SELECT * FROM guesses WHERE game_id = ? ORDER BY created_at",
    args: [gameId],
  });

  return result.rows.map((row) => ({
    id: row.id as string,
    game_id: row.game_id as string,
    character_id: row.character_id as string,
    round_number: row.round_number as number,
    guessed_by_player_id: row.guessed_by_player_id as string | undefined,
    guessed_by_team: row.guessed_by_team as number | undefined,
    guessed_at_turn: row.guessed_at_turn as number | undefined,
    created_at: row.created_at as number,
  }));
}

// Get complete game state
export async function getGameState(gameId: string): Promise<GameState | null> {
  const game = await getGameById(gameId);
  if (!game) return null;

  const players = await getPlayers(gameId);
  const characters = await getCharacters(gameId);
  const roundTeamScores = await getRoundTeamScores(gameId, game.current_round);
  const globalTeamScores = await getGlobalTeamScores(gameId);
  const guesses = await getGuesses(gameId);

  let currentPlayer: Player | undefined;
  if (game.status === "in_progress" || game.status === "turn_in_progress" || game.status === "turn_completed") {
    const orderedPlayers = players
      .filter((p) => p.turn_order !== undefined)
      .sort((a, b) => a.turn_order! - b.turn_order!);
    currentPlayer = orderedPlayers[game.current_turn_index];
  }

  return {
    game,
    players,
    characters,
    currentPlayer,
    roundTeamScores,
    globalTeamScores,
    turnHistory: [],
    guesses,
  };
}
