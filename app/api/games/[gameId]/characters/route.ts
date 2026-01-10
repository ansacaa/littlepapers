import { NextRequest, NextResponse } from "next/server";
import { addCharacter, getGameById, getPlayers, updateGameStatus } from "@/lib/game-helpers";
import { initDatabase } from "@/lib/db";
import { GameEventEmitter, pusherServer } from "@/lib/event-emitter";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  try {
    await initDatabase();
    const { gameId } = await params;
    const body = await request.json();
    const { playerId, characters } = body;

    if (!playerId || !characters || !Array.isArray(characters)) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const game = await getGameById(gameId);
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    const players = await getPlayers(gameId);
    const player = players.find((p) => p.id === playerId);
    if (!player) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }

    // Add each character
    for (const characterText of characters) {
      if (characterText.trim()) {
        await addCharacter(gameId, player, characterText.trim());
      }
    }

    pusherServer.trigger(`game-${gameId}`, "characters_updated", { player });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error adding characters:", error);
    return NextResponse.json(
      { error: "Failed to add characters" },
      { status: 500 }
    );
  }
}
