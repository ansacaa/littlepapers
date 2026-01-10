"use client";

import { FC, use, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { GameState, Character, Player } from "@/lib/types";
import Pusher from "pusher-js";

type GamePhase =
  | "waiting"
  | "ready_to_read"
  | "reading_character"
  | "ready_to_start"
  | "playing"
  | "turn_complete";

const fetchGameState = async (gameId: string) => {
  const response = await fetch(`/api/games/${gameId}`);
  const data = await response.json();
  return data;
};

const TeamData: FC<{
  team1Score: number,
  team2Score: number,
  team1: Player[],
  team2: Player[],
  gameState: GameState
}> = (props) => {
  const { team1Score, team2Score, team1, team2, gameState } = props;
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="bg-blue-100 rounded-xl p-4 shadow-lg">
        <h2 className="font-bold text-blue-900 mb-2">Equipo 1</h2>
        <div className="text-3xl font-bold text-blue-900 mb-2">
          {team1Score}
        </div>
        <div className="space-y-1">
          {team1.map((player: Player) => (
            <div
              key={player.id}
              className={`text-sm ${player.id === gameState.currentPlayer?.id
                ? "font-bold text-blue-900"
                : "text-blue-700"
                }`}
            >
              {player.display_name}
              {player.id === gameState.currentPlayer?.id && " ⭐"}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-purple-100 rounded-xl p-4 shadow-lg">
        <h2 className="font-bold text-purple-900 mb-2">Equipo 2</h2>
        <div className="text-3xl font-bold text-purple-900 mb-2">
          {team2Score}
        </div>
        <div className="space-y-1">
          {team2.map((player: Player) => (
            <div
              key={player.id}
              className={`text-sm ${player.id === gameState.currentPlayer?.id
                ? "font-bold text-purple-900"
                : "text-purple-700"
                }`}
            >
              {player.display_name}
              {player.id === gameState.currentPlayer?.id && " ⭐"}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default function GamePage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = use(params);
  const router = useRouter();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string>("");
  const [phase, setPhase] = useState<GamePhase>("ready_to_read");
  const [currentCharacter, setCurrentCharacter] = useState<Character | null>(
    null
  );
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [guessedCharacters, setGuessedCharacters] = useState<Character[]>([]);
  const [pointsThisTurn, setPointsThisTurn] = useState(0);

  useEffect(() => {
    const storedPlayerId = localStorage.getItem(`player_${gameId}`);
    if (storedPlayerId) {
      setPlayerId(storedPlayerId);
    }

    fetchGameState(gameId).then((data) => {
      setGameState(data)
      setCurrentPlayer(data.currentPlayer)
    }).catch((error) => console.error(error));

  }, [gameId]);



  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          return prev - 1;
        });
      }, 100);
    }

    if (isTimerRunning && timeLeft === 0) {
      setIsTimerRunning(false);
      handleEndTurn();
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timeLeft]);

  const handleReadCharacter = useCallback(async () => {
    try {
      const response = await fetch(`/api/games/${gameId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "get_random_character",
        }),
      });

      const data = await response.json();

      if (data.character) {
        setCurrentCharacter(data.character);
        setPhase("reading_character");
        setTimeLeft(gameState?.game.turn_duration || 0);
      } else {
        // No more characters, round is complete
        router.push(`/results/${gameId}`);
      }
    } catch (error) {
      console.error("Error getting character:", error);
    }
  }, [gameId, gameState]);

  const handleStartTurn = useCallback(async () => {
    if (!gameState) return;

    setTimeLeft(gameState.game.turn_duration);

    // Small delay before starting
    setTimeout(() => {
      setPhase("playing");
      setIsTimerRunning(true);
    }, 500);

    try {
      await fetch(`/api/games/${gameId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start_turn",
        }),
      });
    } catch (error) {
      console.error("Error starting turn:", error);
    }
  }, [gameId, gameState]);

  const handleGuess = useCallback(async () => {
    if (!currentCharacter || !gameState || !currentPlayer) return;

    try {
      // Mark character as guessed
      const response = await fetch(`/api/games/${gameId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "guess_character",
          data: {
            characterId: currentCharacter.id,
            playerId: currentPlayer.id,
            teamNumber: currentPlayer.team_number,
          },
        }),
      });

      // Add to guessed list
      setGuessedCharacters((prev) => [...prev, currentCharacter]);
      setPointsThisTurn((prev) => prev + 1);

      const data = await response.json();
      console.log(data);

      if (data.nextCharacter) {
        setCurrentCharacter(data.nextCharacter);
      } else {
        // No more characters
        setCurrentCharacter(null);
        setIsTimerRunning(false);
        router.push(`/results/${gameId}`);
      }
    } catch (error) {
      console.error("Error guessing character:", error);
    }
  }, [gameId, gameState, currentCharacter, currentPlayer]);

  const handleEndTurn = useCallback(async () => {
    setPhase("turn_complete");
    setIsTimerRunning(false);

    try {
      const response = await fetch(`/api/games/${gameId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "end_turn",
        }),
      });
      const data = await response.json();
      setGameState(data.gameState);
      setCurrentPlayer(data.gameState.currentPlayer);
    } catch (error) {
      console.error("Error ending turn:", error);
    }
  }, [gameId]);

  const handleNextTurn = useCallback(() => {
    setPhase("ready_to_read");
    setCurrentCharacter(null);
    setGuessedCharacters([]);
    setPointsThisTurn(0);
  }, []);

  const { isAdmin, team1, team2, team1Score, team2Score } = useMemo(() => {
    if (!gameState) return { isAdmin: false, team1: [], team2: [], team1Score: 0, team2Score: 0 };

    const isAdmin = gameState.players.find((p) => p.id === playerId)?.is_admin;
    const team1 = gameState.players.filter((p) => p.team_number === 1);
    const team2 = gameState.players.filter((p) => p.team_number === 2);
    const team1Score = gameState.teamScores.find((t) => t.team_number === 1)?.total_score || 0;
    const team2Score = gameState.teamScores.find((t) => t.team_number === 2)?.total_score || 0;
    return { isAdmin, team1, team2, team1Score, team2Score };
  }, [gameState]);

  if (!gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
        <div className="text-white text-2xl">Loading...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
        <TeamData
          team1Score={team1Score}
          team2Score={team2Score}
          team1={team1}
          team2={team2}
          gameState={gameState}
        />
      </div>
    );
  }

  if (phase === "playing" || phase === "reading_character") {
    return (
      <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600 p-4">
        <div className="w-full h-full max-w-4xl mx-auto flex flex-col">
          <div className="bg-white rounded-2xl shadow-2xl p-4 w-full h-full flex flex-col items-center justify-center overflow-hidden">
            <div
              onClick={phase === "playing" ? handleGuess : handleStartTurn}
              className="w-full h-full flex flex-col items-center justify-center cursor-pointer bg-gradient-to-br from-green-400 to-blue-500 rounded-xl p-4 active:scale-95 transition-transform overflow-hidden"
            >
              <div className="flex-1 flex items-center justify-center w-full overflow-hidden">
                <h2 className="text-4xl md:text-6xl font-bold text-white text-center break-words px-4 leading-tight">
                  {currentCharacter?.character_text || ""}
                </h2>
              </div>

              <div className="shrink-0 flex flex-col items-center w-full pt-4 space-y-2">
                <div className="text-4xl font-bold text-white text-center">
                  {timeLeft}
                </div>
                <p className="text-white text-xl text-center">
                  {phase === "playing" ? "Toca para adivinar!" : "Toca para iniciar el turno!"}
                </p>
                {phase === "playing" && (
                  <div className="text-white text-2xl font-bold">
                    Puntos: {pointsThisTurn}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col p-4 bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="max-w-4xl w-full mx-auto space-y-4">
        {/* Teams Display */}
        <TeamData
          team1Score={team1Score}
          team2Score={team2Score}
          team1={team1}
          team2={team2}
          gameState={gameState}
        />

        {/* Current Turn Info */}
        {isAdmin && currentPlayer && phase === "ready_to_read" && (
          <div className="bg-white rounded-xl p-4 shadow-lg text-center">
            <p className="text-2xl font-bold text-gray-800">
              Turno de {currentPlayer.display_name}
            </p>
            <p className="text-gray-600">
              Equipo {currentPlayer.team_number}
            </p>
            <button
              onClick={handleReadCharacter}
              className="w-full max-w-md bg-blue-600 hover:bg-blue-700 text-white font-bold py-8 px-6 rounded-xl text-2xl transition-colors shadow-lg"
            >
              Leer Personaje
            </button>
          </div>
        )}

        {/* Game Area */}
        {isAdmin && phase === "turn_complete" && (
          <div className="bg-white rounded-2xl shadow-2xl p-8 min-h-[400px] flex flex-col items-center justify-center">

            <div className="w-full max-w-md space-y-6">
              <h2 className="text-3xl font-bold text-center text-gray-800 mb-4">
                Turno Terminado!
              </h2>
              <div className="text-5xl font-bold text-center text-green-600 mb-6">
                {pointsThisTurn} Puntos
              </div>
              <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="font-bold text-gray-800 mb-3">
                  Personajes Adivinados:
                </h3>
                <div className="space-y-2">
                  {guessedCharacters.map((char, idx) => (
                    <div key={idx} className="text-gray-700">
                      {idx + 1}. {char.character_text}
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={handleNextTurn}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-6 px-6 rounded-xl text-2xl transition-colors shadow-lg"
              >
                Siguiente Turno
              </button>
            </div>
          </div>
        )}

        {!isAdmin && (
          <div className="bg-white rounded-2xl shadow-2xl p-8 text-center">
            <p className="text-xl text-gray-600">
              Solo el admin puede controlar el juego.
            </p>
            <p className="text-gray-600 mt-2">¡Observa en su dispositivo!</p>
          </div>
        )}
      </div>
    </div>
  );
}
