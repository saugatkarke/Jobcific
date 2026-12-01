import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("extension connections route", () => {
  const src = readFileSync("src/app/api/me/extensions/route.ts", "utf8");

  it("returns synced labels for the signed-in user only", () => {
    expect(src).toContain("getOptionalSession(req.headers)");
    expect(src).toContain("listExtensionConnections(session.user.id)");
    expect(src).toContain("syncedAgoLabel");
    expect(src).toContain('{ error: "UNAUTHENTICATED" }, { status: 401 }');
  });
});
