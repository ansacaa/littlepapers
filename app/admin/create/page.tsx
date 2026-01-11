"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CreateGame() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    adminName: "",
    charactersPerPlayer: "5",
    turnDuration: "60",
    rounds: "3",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("/api/games/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminName: formData.adminName,
          charactersPerPlayer: parseInt(formData.charactersPerPlayer),
          turnDuration: parseInt(formData.turnDuration),
          rounds: parseInt(formData.rounds),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create game");
      }

      const data = await response.json();

      // Store player ID in localStorage
      localStorage.setItem(`player_${data.game.id}`, data.playerId);

      // Navigate to lobby
      router.push(`/lobby/${data.game.id}`);
    } catch (error) {
      console.error("Error creating game:", error);
      alert("Failed to create game. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-8">
          Nuevo Juego
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nombre
            </label>
            <input
              type="text"
              required
              value={formData.adminName}
              onChange={(e) =>
                setFormData({ ...formData, adminName: e.target.value })
              }
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 text-gray-800"
              placeholder="Juan Paco Pedro de la Mar"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Personajes por Jugador
            </label>
            <select
              value={formData.charactersPerPlayer}
              onChange={(e) =>
                setFormData({ ...formData, charactersPerPlayer: e.target.value })
              }
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 text-gray-800"
            >
              <option value="3">3 personajes</option>
              <option value="5">5 personajes</option>
              <option value="7">7 personajes</option>
              <option value="10">10 personajes</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Duración del Turno (segundos)
            </label>
            <select
              value={formData.turnDuration}
              onChange={(e) =>
                setFormData({ ...formData, turnDuration: e.target.value })
              }
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 text-gray-800"
            >
              <option value="30">30 segundos</option>
              <option value="60">60 segundos</option>
              <option value="90">90 segundos</option>
              <option value="120">120 segundos</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Número de Rondas
            </label>
            <select
              value={formData.rounds}
              onChange={(e) =>
                setFormData({ ...formData, rounds: e.target.value })
              }
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 text-gray-800"
            >
              <option value="1">1 ronda</option>
              <option value="2">2 rondas</option>
              <option value="3">3 rondas</option>
              <option value="4">4 rondas</option>
              <option value="5">5 rondas</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-xl text-lg transition-colors shadow-lg"
          >
            {loading ? "Creando..." : "Crear Juego"}
          </button>
        </form>
      </div>
    </div>
  );
}
