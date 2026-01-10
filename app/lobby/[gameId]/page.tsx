"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { GameState, Player } from "@/lib/types";
import Pusher from "pusher-js";

const fetchGameState = async (gameId: string) => {
  const response = await fetch(`/api/games/${gameId}`);
  const data = await response.json();
  return data;
};

export default function LobbyPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = use(params);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string>("");
  const [characters, setCharacters] = useState<string[]>([]);
  const [currentCharacter, setCurrentCharacter] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const router = useRouter();


  // useEffect(() => {
  //   const storedPlayerId = localStorage.getItem(`player_${gameId}`);
  //   if (storedPlayerId) {
  //     setPlayerId(storedPlayerId);
  //   }

  //   // Connect to SSE for real-time updates
  //   const eventSource = new EventSource(`/api/games/${gameId}/events`);

  //   eventSource.onmessage = (event) => {
  //     const data = JSON.parse(event.data);

  //     console.log("event");
  //     console.log(data);

  //     if (data.event === "initial" || data.event === "player_joined") {
  //       console.log("Will change game state");
  //       setGameState(data.data);
  //     } else if (data.event === "all_characters_submitted") {
  //       setGameState((prev) => {
  //         if (prev) {
  //           return { ...prev, game: { ...prev.game, status: "ready_to_start" } };
  //         }
  //         return prev;
  //       });
  //     } else if (data.event === "game_started") {
  //       // Navigate to game screen
  //       router.push(`/game/${gameId}`);
  //     }
  //   };

  //   return () => {
  //     eventSource.close();
  //   };
  // }, [gameId, router]);

  useEffect(() => {
    // Get player id from localStorage
    const storedPlayerId = localStorage.getItem(`player_${gameId}`);
    if (storedPlayerId) {
      setPlayerId(storedPlayerId);
    }

    // Get initial game state
    fetchGameState(gameId).then((data) => {
      setGameState(data);
    });

    // Initialize Pusher Client
    const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    });

    // Subscribe to the specific game channel
    const channel = pusher.subscribe(`game-${gameId}`);

    // Bind to player joined event
    channel.bind('player_joined', (data: any) => {
      setGameState((prev) => {
        const playerExists = prev?.players.find((p) => p.id === data.player.id);
        if (playerExists) {
          return prev;
        }
        if (prev) {
          return { ...prev, players: [...prev.players, data.player] };
        }
        return prev;
      });
    });

    // Bind to characters updated event
    channel.bind('characters_updated', (data: any) => {
      setGameState((prev) => {
        const playerExists = prev?.players.find((p) => p.id === data.player.id);
        if (!playerExists) {
          return prev;
        }
        if (prev) {
          return { ...prev, players: prev.players.map((p) => p.id === data.player.id ? data.player : p) };
        }
        return prev;
      });
    });

    channel.bind('game_event', (data: any) => {
      if (data.event === 'game_started') {
        router.push(`/game/${gameId}`);
      }
    });

    // Cleanup on unmount
    return () => {
      pusher.unsubscribe(`game-${gameId}`);
      pusher.disconnect();
    };
  }, [gameId]);

  useEffect(() => {
    if (!gameState) return;
    const currentPlayer = gameState.players.find((p) => p.id === playerId);
    if (currentPlayer) {
      setSubmitted(currentPlayer.characters_submitted >= gameState.game.characters_per_player);
    }
  }, [gameState]);

  const isAdmin = useMemo(() => gameState?.players.find((p) => p.id === playerId)?.is_admin, [gameState, playerId]);
  const currentPlayer = useMemo(() => gameState?.players.find((p) => p.id === playerId), [gameState, playerId]);
  const allSubmitted = useMemo(() => gameState?.players.every(
    (p) => p.characters_submitted >= gameState?.game.characters_per_player
  ), [gameState]);

  const handleDeleteCharacter = (index: number) => {
    setCharacters(characters.filter((_, i) => i !== index));
  };

  const handleAddCharacter = () => {
    if (currentCharacter.trim() && gameState) {
      if (characters.length < gameState.game.characters_per_player) {
        setCharacters([...characters, currentCharacter.trim()]);
        setCurrentCharacter("");
      }
    }
  };

  const handleSubmitCharacters = async () => {
    if (characters.length === gameState?.game.characters_per_player) {
      try {
        const response = await fetch(`/api/games/${gameId}/characters`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playerId,
            characters,
          }),
        });

        if (response.ok) {
          setSubmitted(true);
        }
      } catch (error) {
        console.error("Error submitting characters:", error);
        alert("Failed to submit characters");
      }
    }
  };

  const handleStartGame = async () => {
    try {
      await fetch(`/api/games/${gameId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start_game",
        }),
      });
    } catch (error) {
      console.error("Error starting game:", error);
    }
  };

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
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-2xl p-6">
          <h1 className="text-3xl font-bold text-center text-gray-800 mb-4">
            Little Papers
          </h1>
          <div className="text-center">
            <p className="text-gray-600 mb-2">Código de Juego:</p>
            <p className="text-4xl font-mono font-bold text-blue-600">
              {gameState.game.join_code}
            </p>
          </div>
          <div className="mt-4 text-center text-sm text-gray-600">
            <p>Personajes por jugador: {gameState.game.characters_per_player}</p>
            <p>Duración del turno: {gameState.game.turn_duration} segundos</p>
          </div>
        </div>

        {/* Players List */}
        <div className="bg-white rounded-2xl shadow-2xl p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            Jugadores ({gameState.players.length})
          </h2>
          <div className="space-y-2">
            {gameState.players.map((player: Player) => (
              <div
                key={player.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <span className="font-medium text-gray-800">
                  {player.display_name}
                  {player.is_admin && (
                    <span className="ml-2 text-xs bg-blue-500 text-white px-2 py-1 rounded">
                      ADMIN
                    </span>
                  )}
                </span>
                <span className="text-sm text-gray-600">
                  {player.characters_submitted}/{gameState.game.characters_per_player}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Character Submission */}
        {gameState && !submitted && currentPlayer && (
          <div className="bg-white rounded-2xl shadow-2xl p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              Envía tus personajes ({characters.length}/
              {gameState.game.characters_per_player})
            </h2>

            <div className="space-y-3">
              {characters.map((char, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-green-50 rounded-lg text-gray-800">
                  <span>
                    {idx + 1}. {char}
                  </span>
                  <button
                    onClick={() => handleDeleteCharacter(idx)}
                    className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                    title="Eliminar"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {characters.length < gameState.game.characters_per_player && (
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={currentCharacter}
                  onChange={(e) => setCurrentCharacter(e.target.value)}
                  onKeyUp={(e) => e.key === "Enter" && handleAddCharacter()}
                  placeholder={`Personaje que no conoce ni Dios`}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 text-gray-800"
                />
                <button
                  onClick={handleAddCharacter}
                  disabled={!currentCharacter.trim()}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-3 px-6 rounded-xl transition-colors"
                >
                  Agregar Personaje
                </button>
              </div>
            )}

            {characters.length === gameState.game.characters_per_player && (
              <button
                onClick={handleSubmitCharacters}
                className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 rounded-xl transition-colors"
              >
                Enviar Personajes
              </button>
            )}
          </div>
        )}

        {gameState && submitted && (
          <div className="bg-white rounded-2xl shadow-2xl p-6">
            <p className="text-center text-green-600 font-bold text-xl">
              Personajes enviados! Esperando a otros jugadores...
            </p>
          </div>
        )}

        {/* Admin Start Button */}
        {isAdmin && allSubmitted && (
          <button
            onClick={handleStartGame}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-6 px-6 rounded-xl text-xl transition-colors shadow-lg"
          >
            Iniciar Juego
          </button>
        )}
      </div>
    </div>
  );
}
