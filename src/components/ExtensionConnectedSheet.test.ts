import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("ExtensionConnectedSheet", () => {
  const src = readFileSync(
    "src/components/ExtensionConnectedSheet.tsx",
    "utf8",
  );

  it("uses the same bottom sheet chrome as plan changes", () => {
    expect(src).toContain("createPortal");
    expect(src).toContain("plan-sheet-root");
    expect(src).toContain("plan-sheet-backdrop");
    expect(src).toContain("plan-sheet-grabber");
    expect(src).toContain("plan-sheet-head");
    expect(src).toContain('role="dialog"');
    expect(src).toContain('aria-modal="true"');
    expect(src).toContain("plan-sheet-close");
    expect(src).toContain('className="btn-primary plan-sheet-cta w-full"');
  });

  it("lists only connected extensions with their synced status", () => {
    expect(src).toContain("connections.find(");
    expect(src).toContain("if (!connection) return null");
    expect(src).toContain("Connected");
    expect(src).toContain("connection.syncedLabel");
    expect(src).not.toContain("Not connected yet");
  });

  it("warns the user to refresh open job boards before Pro features load", () => {
    expect(src).toContain("Extension connected");
    expect(src).toContain(
      "Refresh any open Indeed, LinkedIn, or Seek tab to start using Pro features.",
    );
    expect(src).toContain("Got it");
    expect(src).toContain("JOB_BOARD_LINKS");
  });
});
