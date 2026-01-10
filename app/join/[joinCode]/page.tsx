"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";

export default function JoinGame({
  params,
}: {
  params: Promise<{ joinCode: string }>;
}) {
  const { joinCode } = use(params);
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/games/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          joinCode: joinCode.toUpperCase(),
          displayName,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to join game");
      }

      const data = await response.json();

      // Store player ID in localStorage
      localStorage.setItem(`player_${data.game.id}`, data.player.id);

      // Navigate to lobby
      router.push(`/lobby/${data.game.id}`);
    } catch (err) {
      console.error("Error joining game:", err);
      setError(err instanceof Error ? err.message : "Failed to join game");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-4">
          Unirme al Juego
        </h1>

        <div className="text-center mb-8">
          <p className="text-gray-600 mb-2">Código de Juego:</p>
          <p className="text-4xl font-mono font-bold text-blue-600">
            {joinCode.toUpperCase()}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nombre
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 text-gray-800"
              placeholder="Juan Paco Pedro de la Mar"
              autoFocus
            />
          </div>

          <button
            type="submit"
            disabled={loading || !displayName.trim()}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-xl text-lg transition-colors shadow-lg"
          >
            {loading ? "Uniendose..." : "Unirme al Juego"}
          </button>
        </form>
      </div>
    </div>
  );
}
