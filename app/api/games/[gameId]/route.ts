import { NextRequest, NextResponse } from "next/server";
import { getGameState } from "@/lib/game-helpers";
import { initDatabase } from "@/lib/db";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  try {
    await initDatabase();
    const { gameId } = await params;

    const gameState = await getGameState(gameId);
    if (!gameState) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    return NextResponse.json(gameState);
  } catch (error) {
    console.error("Error getting game state:", error);
    return NextResponse.json(
      { error: "Failed to get game state" },
      { status: 500 }
    );
  }
}
