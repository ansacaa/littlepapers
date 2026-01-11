export interface Game {
  id: string;
  join_code: string;
  characters_per_player: number;
  turn_duration: number;
  status: GameStatus;
  current_turn_index: number;
  current_round: number;
  created_at: number;
  started_at?: number;
  admin_player_id?: string;
  rounds: number;
}

export type GameStatus =
  | "waiting_for_players"
  | "ready_to_start"
  | "in_progress"
  | "turn_in_progress"
  | "turn_completed"
  | "round_completed"
  | "game_completed";

export interface Player {
  id: string;
  game_id: string;
  display_name: string;
  is_admin: boolean;
  team_number?: number;
  turn_order?: number;
  characters_submitted: number;
  joined_at: number;
}

export interface Character {
  id: string;
  game_id: string;
  player_id: string;
  character_text: string;
  is_played: boolean;
  guessed_by_player_id?: string;
  guessed_by_team?: number;
  guessed_at_turn?: number;
  round_played?: number;
  created_at: number;
}

export interface Guess {
  id: string;
  game_id: string;
  character_id: string;
  round_number: number;
  guessed_by_player_id?: string;
  guessed_by_team?: number;
  guessed_at_turn?: number;
  created_at: number;
}

export interface TurnHistory {
  id: string;
  game_id: string;
  round_number: number;
  turn_index: number;
  player_id: string;
  team_number: number;
  points_earned: number;
  started_at?: number;
  completed_at?: number;
}

export interface TeamScore {
  id: string;
  game_id: string;
  team_number: number;
  total_score: number;
}

export interface GameState {
  game: Game;
  players: Player[];
  characters: Character[];
  currentPlayer?: Player;
  roundTeamScores: TeamScore[];
  globalTeamScores: TeamScore[];
  turnHistory: TurnHistory[];
  guesses: Guess[];
}
