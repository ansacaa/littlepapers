"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");

  const createGame = () => {
    router.push("/admin/create");
  };

  const joinGame = () => {
    if (joinCode.trim()) {
      router.push(`/join/${joinCode.toUpperCase()}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 space-y-6">
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-8">
          Little Papers
        </h1>

        <button
          onClick={createGame}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 rounded-xl text-lg transition-colors shadow-lg"
        >
          Nuevo Juego
        </button>

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-gray-300"></div>
          <span className="flex-shrink mx-4 text-gray-600">or</span>
          <div className="flex-grow border-t border-gray-300"></div>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            placeholder="Código de Juego"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl text-center text-lg font-mono uppercase focus:outline-none focus:border-purple-500 text-gray-800"
            maxLength={6}
          />
          <button
            onClick={joinGame}
            disabled={!joinCode.trim()}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-xl text-lg transition-colors shadow-lg"
          >
            Unirme al Juego
          </button>
        </div>
      </div>
    </div>
  );
}
