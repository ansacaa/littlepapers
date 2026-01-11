"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { GameState, Character, Player } from "@/lib/types";

export default function ResultsPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = use(params);
  const router = useRouter();
  const [gameState, setGameState] = useState<GameState | null>(null);

  const fetchGameState = useCallback(async () => {
    try {
      const response = await fetch(`/api/games/${gameId}`);
      const data = await response.json();
      setGameState(data);
    } catch (error) {
      console.error("Error fetching game state:", error);
    }
  }, [gameId]);

  useEffect(() => {
    fetchGameState();
  }, [fetchGameState]);

  const handleNextRound = useCallback(async () => {
    try {
      const response = await fetch(`/api/games/${gameId}/actions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "next_round" }),
      });
      if (response.ok) {
        router.push(`/game/${gameId}`);
      } else {
        console.error("Failed to start next round");
      }
    } catch (error) {
      console.error("Error starting next round:", error);
    }
  }, [gameId, router]);

  // Group players by team
  const {
    team1,
    team2,
    team1Score,
    team2Score,
    winningTeam,
    globalWinningTeam,
    team1Characters,
    team2Characters,
    isGameFinished,
    currentRound,
    totalRounds,
    globalTeam1Score,
    globalTeam2Score,
  } = useMemo(() => {
    if (!gameState) return {
      team1: [],
      team2: [],
      team1Score: 0,
      team2Score: 0,
      winningTeam: 0,
      team1Characters: [],
      team2Characters: [],
    };
    const team1 = gameState.players.filter((p) => p.team_number === 1);
    const team2 = gameState.players.filter((p) => p.team_number === 2);
    const team1Score =
      gameState.roundTeamScores.find((t) => t.team_number === 1)?.total_score || 0;
    const team2Score =
      gameState.roundTeamScores.find((t) => t.team_number === 2)?.total_score || 0;
    const globalTeam1Score =
      gameState.globalTeamScores.find((t) => t.team_number === 1)?.total_score || 0;
    const globalTeam2Score =
      gameState.globalTeamScores.find((t) => t.team_number === 2)?.total_score || 0;



    // Group guessed characters by team
    const team1Characters = gameState.characters.filter(
      (c) => c.is_played && c.guessed_by_team === 1
    );
    const team2Characters = gameState.characters.filter(
      (c) => c.is_played && c.guessed_by_team === 2
    );

    const isGameFinished = gameState.game.current_round >= gameState.game.rounds;
    const currentRound = gameState.game.current_round;
    const totalRounds = gameState.game.rounds;

    const winningTeam = team1Score > team2Score ? 1 : team2Score > team1Score ? 2 : 0;
    const globalWinningTeam = globalTeam1Score > globalTeam2Score ? 1 : globalTeam2Score > globalTeam1Score ? 2 : 0;

    return {
      team1,
      team2,
      team1Score,
      team2Score,
      winningTeam,
      team1Characters,
      team2Characters,
      isGameFinished,
      currentRound,
      totalRounds,
      globalTeam1Score,
      globalTeam2Score,
      globalWinningTeam,
    }
  }, [gameState])

  if (!gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
        <div className="text-white text-2xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col p-4 bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="max-w-4xl w-full mx-auto space-y-6">
        {/* Winner Announcement */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-2xl font-bold text-center text-gray-500 mb-2">
            {isGameFinished ? "Juego Terminado" : `Ronda ${currentRound} de ${totalRounds} Completada`}

          </h2>
          {isGameFinished && (
            <div className="flex flex-col items-center mb-4">
              <h1 className="text-4xl font-bold text-center text-gray-900 mb-2">
                {globalWinningTeam === 0 ? "Empate Global" : `!Equipo ${globalWinningTeam} gana el juego!`}
              </h1>
              <h2 className="text-3xl text-center text-gray-900">
                {globalTeam1Score} - {globalTeam2Score}
              </h2>
            </div>
          )}


          <div>
            <h2 className="text-xl font-bold text-center text-gray-500 mb-2">
              Marcador parcial ronda {currentRound}:
            </h2>
            <h3 className="text-2xl font-bold text-center text-gray-500 mb-4">
              {winningTeam === 0 ? "Empate" : `Equipo ${winningTeam} Gana!`}
            </h3>
            <p className="text-xl text-center text-gray-500">
              {team1Score} - {team2Score}
            </p>
            {!isGameFinished && <p className="text-xl text-center text-gray-500">
              Marcador global: {globalTeam1Score} - {globalTeam2Score}
            </p>}
          </div>

        </div>

        {/* Final Scores */}
        <div className="grid grid-cols-2 gap-4">
          <div className={`rounded-xl p-6 shadow-lg ${winningTeam === 1 ? 'bg-yellow-100 ring-4 ring-yellow-400' : 'bg-blue-100'}`}>
            <h2 className="font-bold text-blue-900 mb-3 text-xl">Equipo 1 {isGameFinished ? '' : `Ronda ${currentRound}`}</h2>
            <div className="text-5xl font-bold text-blue-900 mb-4">
              {isGameFinished ? globalTeam1Score : team1Score}
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-blue-900">Jugadores:</h3>
              {team1.map((player: Player) => (
                <div key={player.id} className="text-blue-700">
                  {player.display_name}
                </div>
              ))}
            </div>
          </div>

          <div className={`rounded-xl p-6 shadow-lg ${winningTeam === 2 ? 'bg-yellow-100 ring-4 ring-yellow-400' : 'bg-purple-100'}`}>
            <h2 className="font-bold text-purple-900 mb-3 text-xl">Equipo 2 {isGameFinished ? '' : `Ronda ${currentRound}`}</h2>
            <div className="text-5xl font-bold text-purple-900 mb-4">
              {isGameFinished ? globalTeam2Score : team2Score}
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-purple-900">Jugadores:</h3>
              {team2.map((player: Player) => (
                <div key={player.id} className="text-purple-700">
                  {player.display_name}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Guessed Characters */}
        <div className="bg-white rounded-2xl shadow-2xl p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
            Personajes Adivinados
          </h2>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold text-blue-900 mb-3 text-lg">
                Equipo 1 ({team1Characters.length} personajes)
              </h3>
              <div className="space-y-2">
                {team1Characters.map((char: Character, idx: number) => (
                  <div
                    key={char.id}
                    className="p-3 bg-blue-50 rounded-lg text-gray-800"
                  >
                    {idx + 1}. {char.character_text}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-bold text-purple-900 mb-3 text-lg">
                Equipo 2 ({team2Characters.length} personajes)
              </h3>
              <div className="space-y-2">
                {team2Characters.map((char: Character, idx: number) => (
                  <div
                    key={char.id}
                    className="p-3 bg-purple-50 rounded-lg text-gray-800"
                  >
                    {idx + 1}. {char.character_text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Previous Rounds History */}
        {(isGameFinished && gameState.guesses && gameState.guesses.length > 0) && (
          <div className="bg-white rounded-2xl shadow-2xl p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
              Historial de Rondas
            </h2>
            <div className="space-y-6">
              {Array.from({ length: gameState.game.current_round - (isGameFinished ? 0 : 1) }).map((_, i) => {
                const roundNum = i + 1;
                const roundGuesses = gameState.guesses.filter(g => g.round_number === roundNum);
                if (roundGuesses.length === 0) return null;

                return (
                  <div key={roundNum} className="border-t pt-4 first:border-0">
                    <h3 className="text-xl font-bold text-gray-700 mb-3 text-center">Ronda {roundNum}</h3>
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Team 1 Guesses */}
                      <div>
                        <h4 className="font-bold text-blue-900 mb-2">Equipo 1</h4>
                        <ul className="list-disc list-inside text-gray-700">
                          {roundGuesses.filter(g => g.guessed_by_team === 1).map(g => {
                            const char = gameState.characters.find(c => c.id === g.character_id);
                            return <li key={g.id}>{char?.character_text || "Unknown"}</li>
                          })}
                        </ul>
                      </div>
                      {/* Team 2 Guesses */}
                      <div>
                        <h4 className="font-bold text-purple-900 mb-2">Equipo 2</h4>
                        <ul className="list-disc list-inside text-gray-700">
                          {roundGuesses.filter(g => g.guessed_by_team === 2).map(g => {
                            const char = gameState.characters.find(c => c.id === g.character_id);
                            return <li key={g.id}>{char?.character_text || "Unknown"}</li>
                          })}
                        </ul>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          {!isGameFinished ? (
            <button
              onClick={handleNextRound}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 rounded-xl text-lg transition-colors shadow-lg"
            >
              Siguiente Ronda
            </button>
          ) : (
            <button
              onClick={() => router.push("/")}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 rounded-xl text-lg transition-colors shadow-lg"
            >
              Nueva Partida
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
