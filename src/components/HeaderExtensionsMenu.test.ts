import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readExtensionConnections } from "./HeaderExtensionsMenu";

describe("HeaderExtensionsMenu", () => {
  const src = readFileSync("src/components/HeaderExtensionsMenu.tsx", "utf8");

  it("names the header control Extension status and leads with the Chrome logo", () => {
    expect(src).toContain("Extension status");
    expect(src).not.toContain(">Extensions<");
    expect(src).toContain('aria-haspopup="true"');
    expect(src).toContain("aria-expanded={open}");
    const trigger = src.slice(src.indexOf("<button"), src.indexOf("</button>"));
    const logo = trigger.indexOf('src="/chrome_logo.webp"');
    expect(logo).toBeGreaterThan(-1);
    expect(logo).toBeLessThan(trigger.lastIndexOf("Extension status"));
    expect(trigger).not.toContain("Reconnect");
    expect(src).toContain(
      '{anyConnected ? "Reconnect extension" : "Connect extension"}',
    );
    expect(src).toContain("EXTENSION_CONNECT_HREF");
    expect(src).toContain("reloadDocument");
  });

  it("lists every extension with its connection status", () => {
    expect(src).toContain("EXTENSIONS.map");
    expect(src).toContain(">Connected<");
    expect(src).toContain("Not connected yet");
    expect(src).toContain("connection.syncedLabel");
    expect(src).toContain('"/api/me/extensions"');
    expect(src).toContain("Get extension");
  });
});

describe("readExtensionConnections", () => {
  it("keeps one synced label per known extension", () => {
    expect(
      readExtensionConnections({
        connections: [
          { client: "indeed", syncedLabel: "Synced 2 hr ago" },
          { client: "indeed", syncedLabel: "Synced 1 hr ago" },
          { client: "nope", syncedLabel: "Synced just now" },
          { client: "seek", syncedLabel: 4 },
          { client: "linkedin", syncedLabel: "Synced just now" },
        ],
      }),
    ).toEqual([
      { client: "indeed", syncedLabel: "Synced 2 hr ago" },
      { client: "linkedin", syncedLabel: "Synced just now" },
    ]);
  });

  it("returns nothing for a malformed payload", () => {
    expect(readExtensionConnections(null)).toEqual([]);
    expect(readExtensionConnections({ connections: "indeed" })).toEqual([]);
  });
});
