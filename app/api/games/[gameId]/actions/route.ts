import { NextRequest, NextResponse } from "next/server";
import {
  assignTeamsAndTurns,
  getGameById,
  updateGameStatus,
  markCharacterGuessed,
  updateTeamScore,
  getPlayers,
  getGameState,
  getRandomCharacter,
  startNextRound
} from "@/lib/game-helpers";
import { initDatabase, db } from "@/lib/db";
import { pusherServer } from "@/lib/event-emitter";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  try {
    await initDatabase();
    const { gameId } = await params;
    const body = await request.json();
    const { action, data } = body;

    const game = await getGameById(gameId);
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    switch (action) {
      case "start_game": {
        // Assign teams and create turn order
        await assignTeamsAndTurns(gameId);
        pusherServer.trigger(`game-${gameId}`, "game_event", { event: "game_started" });
        return NextResponse.json({ success: true });
      }

      case "start_turn": {
        await updateGameStatus(gameId, "turn_in_progress");
        return NextResponse.json({ success: true });
      }

      case "guess_character": {
        const { characterId, playerId, teamNumber } = data;
        await markCharacterGuessed(
          gameId,
          characterId,
          playerId,
          teamNumber,
          game.current_turn_index,
          game.current_round
        );
        await updateTeamScore(gameId, teamNumber, 1, game.current_round);
        const nextCharacter = await getRandomCharacter(gameId);
        if (!nextCharacter) {
          await updateGameStatus(gameId, "round_completed");
        }
        return NextResponse.json({ success: true, nextCharacter });
      }

      case "end_turn": {
        await updateGameStatus(gameId, "turn_completed");

        // Move to next turn
        const players = await getPlayers(gameId);
        const playersWithTurns = players.filter((p) => p.turn_order !== undefined);
        const nextTurnIndex = (game.current_turn_index + 1) % playersWithTurns.length;

        await db.execute({
          sql: "UPDATE games SET current_turn_index = ?, status = ? WHERE id = ?",
          args: [nextTurnIndex, "in_progress", gameId],
        });

        const state = await getGameState(gameId);

        return NextResponse.json({ success: true, gameState: state });
      }

      case "get_random_character":
        const character = await getRandomCharacter(gameId);
        return NextResponse.json({ success: !!character, character });

      case "next_round": {
        try {
          await initDatabase();
          const { gameId } = await params;
          await startNextRound(gameId);
          return NextResponse.json({ success: true });
        } catch (error) {
          console.error("Error starting next round:", error);
          return NextResponse.json(
            { error: "Failed to start next round" },
            { status: 500 }
          );
        }
      }

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("Error performing game action:", error);
    return NextResponse.json(
      { error: "Failed to perform action" },
      { status: 500 }
    );
  }
}
