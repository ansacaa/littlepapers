import { NextRequest } from "next/server";
import { GameEventEmitter } from "@/lib/event-emitter";
import { getGameState } from "@/lib/game-helpers";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // Send initial game state
      const gameState = await getGameState(gameId);
      if (gameState) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ event: "initial", data: gameState })}\n\n`)
        );
      }

      // Subscribe to game events
      const unsubscribe = GameEventEmitter.getInstance().subscribe(gameId, (eventData) => {
        console.log("Event received:", eventData);
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(eventData)}\n\n`)
        );
      });

      // Keep connection alive with heartbeat
      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(": heartbeat\n\n"));
      }, 30000);

      // Cleanup on close
      request.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe();
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
