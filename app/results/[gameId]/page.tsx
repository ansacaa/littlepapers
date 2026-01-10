"use client";

import { use, useEffect, useState } from "react";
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

  useEffect(() => {
    fetchGameState();
  }, [gameId]);

  const fetchGameState = async () => {
    try {
      const response = await fetch(`/api/games/${gameId}`);
      const data = await response.json();
      setGameState(data);
    } catch (error) {
      console.error("Error fetching game state:", error);
    }
  };

  if (!gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
        <div className="text-white text-2xl">Loading...</div>
      </div>
    );
  }

  // Group players by team
  const team1 = gameState.players.filter((p) => p.team_number === 1);
  const team2 = gameState.players.filter((p) => p.team_number === 2);
  const team1Score =
    gameState.teamScores.find((t) => t.team_number === 1)?.total_score || 0;
  const team2Score =
    gameState.teamScores.find((t) => t.team_number === 2)?.total_score || 0;

  const winningTeam = team1Score > team2Score ? 1 : team2Score > team1Score ? 2 : 0;

  // Group guessed characters by team
  const team1Characters = gameState.characters.filter(
    (c) => c.is_played && c.guessed_by_team === 1
  );
  const team2Characters = gameState.characters.filter(
    (c) => c.is_played && c.guessed_by_team === 2
  );

  return (
    <div className="min-h-screen flex flex-col p-4 bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="max-w-4xl w-full mx-auto space-y-6">
        {/* Winner Announcement */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {winningTeam === 0 ? (
            <div>
              <h1 className="text-4xl font-bold text-center text-gray-800 mb-4">
                Es un empate!
              </h1>
              <p className="text-2xl text-center text-gray-600">
                Ambas equipos marcaron {team1Score} puntos
              </p>
            </div>
          ) : (
            <div>
              <h1 className="text-4xl font-bold text-center text-gray-800 mb-4">
                Equipo {winningTeam} Gana!
              </h1>
              <p className="text-2xl text-center text-gray-600">
                {winningTeam === 1 ? team1Score : team2Score} -
                {winningTeam === 1 ? team2Score : team1Score}
              </p>
            </div>
          )}
        </div>

        {/* Final Scores */}
        <div className="grid grid-cols-2 gap-4">
          <div className={`rounded-xl p-6 shadow-lg ${winningTeam === 1 ? 'bg-yellow-100 ring-4 ring-yellow-400' : 'bg-blue-100'}`}>
            <h2 className="font-bold text-blue-900 mb-3 text-xl">Equipo 1</h2>
            <div className="text-5xl font-bold text-blue-900 mb-4">
              {team1Score}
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
            <h2 className="font-bold text-purple-900 mb-3 text-xl">Equipo 2</h2>
            <div className="text-5xl font-bold text-purple-900 mb-4">
              {team2Score}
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

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={() => router.push("/")}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 rounded-xl text-lg transition-colors shadow-lg"
          >
            Nueva Partida
          </button>
        </div>
      </div>
    </div>
  );
}
