import { NextRequest, NextResponse } from "next/server";
import { startNextRound } from "@/lib/game-helpers";
import { initDatabase } from "@/lib/db";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ gameId: string }> }
) {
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
