import { describe, expect, it } from "vitest";
import {
  EXTENSION_CONNECT_HREF,
  JOB_BOARD_LINKS,
} from "./portal-next-steps";

describe("portal next steps", () => {
  it("sends connect through the existing prepare handshake", () => {
    expect(EXTENSION_CONNECT_HREF).toBe("/extension/prepare");
  });

  it("lists Indeed, LinkedIn, and a single Seek link as the next job boards", () => {
    expect(JOB_BOARD_LINKS.map((board) => [board.label, board.href])).toEqual([
      ["Indeed", "https://www.indeed.com"],
      ["LinkedIn", "https://www.linkedin.com/jobs/"],
      ["Seek", "https://www.seek.com"],
    ]);
  });
});
