import { NextRequest, NextResponse } from "next/server";
import { listExtensionConnections } from "@/lib/extension-auth";
import { syncedAgoLabel } from "@/lib/extensions";
import { getOptionalSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = await getOptionalSession(req.headers);
  if (!session?.user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }
  try {
    const now = new Date();
    const connections = (
      await listExtensionConnections(session.user.id)
    ).map((connection) => ({
      client: connection.client,
      syncedLabel: syncedAgoLabel(connection.lastSyncedAt, now),
    }));
    return NextResponse.json({ connections });
  } catch (error) {
    console.error("Could not load extension connections", error);
    return NextResponse.json({ error: "UNAVAILABLE" }, { status: 500 });
  }
}
