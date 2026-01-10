import { NextRequest, NextResponse } from "next/server";
import { getGameByJoinCode, addPlayer, updateGameStatus } from "@/lib/game-helpers";
import { initDatabase } from "@/lib/db";
import { GameEventEmitter, pusherServer } from "@/lib/event-emitter";

export async function POST(request: NextRequest) {
  try {
    await initDatabase();
    const gameEvents = GameEventEmitter.getInstance();

    const body = await request.json();
    const { joinCode, displayName } = body;

    if (!joinCode || !displayName) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get game
    const game = await getGameByJoinCode(joinCode.toUpperCase());
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    // Check if game is still accepting players
    if (game.status !== "waiting_for_players" && game.status !== "ready_to_start") {
      return NextResponse.json(
        { error: "Game has already started" },
        { status: 400 }
      );
    }

    // Add player
    const player = await addPlayer(game.id, displayName, false);

    // Emit player joined event
    updateGameStatus(game.id, "waiting_for_players");
    pusherServer.trigger(`game-${game.id}`, "player_joined", { player });

    return NextResponse.json({
      game,
      player,
    });
  } catch (error) {
    console.error("Error joining game:", error);
    return NextResponse.json(
      { error: "Failed to join game" },
      { status: 500 }
    );
  }
}
