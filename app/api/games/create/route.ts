import { NextRequest, NextResponse } from "next/server";
import { createGame, addPlayer } from "@/lib/game-helpers";
// import { initDatabase } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    // Initialize database if needed - SKIPPED FOR POSTGRES
    // await initDatabase();

    const body = await request.json();
    const { charactersPerPlayer, turnDuration, adminName, rounds } = body;

    if (!charactersPerPlayer || !turnDuration || !adminName) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Create game
    const { game, adminPlayerId } = await createGame(
      Number(charactersPerPlayer),
      Number(turnDuration),
      Number(rounds || 3)
    );

    // Add admin as first player
    await addPlayer(game.id, adminName, true, adminPlayerId);

    return NextResponse.json({
      game,
      playerId: adminPlayerId,
    });
  } catch (error) {
    console.error("Error creating game:", error);
    return NextResponse.json(
      { error: "Failed to create game" },
      { status: 500 }
    );
  }
}
