"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const PLATFORMS = [
  {
    client: "indeed",
    name: "Indeed",
    src: "/Logos/indeed-chrome-extension.png",
  },
  {
    client: "linkedin",
    name: "LinkedIn",
    src: "/Logos/linkedin-chrome-extension.png",
  },
  {
    client: "seek",
    name: "Seek",
    src: "/Logos/seek-chrome-extension.png",
  },
] as const;

const HOLD_MS = 2600;
const LEAVE_MS = 680;

function PlatformFace({
  platform,
  showLogo,
}: {
  platform: (typeof PLATFORMS)[number];
  showLogo: boolean;
}) {
  return (
    <>
      <span className={`hero-platform-mark is-${platform.client}`}>
        {showLogo ? (
          <Image
            src={platform.src}
            alt=""
            width={256}
            height={256}
            className="hero-platform-logo"
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
            unoptimized
          />
        ) : null}
      </span>
      {platform.name}.
    </>
  );
}

export function HeroPlatformCycle() {
  const rootRef = useRef<HTMLSpanElement>(null);
  const currentRef = useRef(0);
  const [current, setCurrent] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [widths, setWidths] = useState<number[]>([]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const measure = () => {
      const nodes = root.querySelectorAll<HTMLElement>("[data-platform-sizer]");
      const next = Array.from(nodes, (node) =>
        Math.ceil(node.getBoundingClientRect().width),
      );
      setWidths((prev) =>
        prev.length === next.length &&
        prev.every((width, index) => width === next[index])
          ? prev
          : next,
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    document.fonts?.ready.then(measure).catch(() => {});

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;

    let leaveTimer = 0;
    const tick = () => {
      const prev = currentRef.current;
      const next = (prev + 1) % PLATFORMS.length;
      currentRef.current = next;
      setLeaving(prev);
      setCurrent(next);
      window.clearTimeout(leaveTimer);
      leaveTimer = window.setTimeout(() => setLeaving(null), LEAVE_MS);
    };

    const id = window.setInterval(tick, HOLD_MS);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(leaveTimer);
    };
  }, []);

  const measured =
    widths.length === PLATFORMS.length && widths.every((width) => width > 0);

  return (
    <>
      <span className="sr-only">Indeed, LinkedIn, and Seek.</span>
      <span className="hero-platform-static" aria-hidden="true">
        Indeed, LinkedIn, and Seek.
      </span>
      <span
        ref={rootRef}
        className={measured ? "hero-platform is-measured" : "hero-platform"}
        style={measured ? { width: widths[current] } : undefined}
        aria-hidden="true"
      >
        <span className="hero-platform-sizers">
          {PLATFORMS.map((platform) => (
            <span
              key={platform.client}
              className="hero-platform-sizer"
              data-platform-sizer=""
            >
              <PlatformFace platform={platform} showLogo={false} />
            </span>
          ))}
        </span>
        <span className="hero-platform-stage">
          {PLATFORMS.map((platform, index) => {
            const state =
              index === current
                ? "is-active"
                : index === leaving
                  ? "is-leaving"
                  : "";
            return (
              <span
                key={platform.client}
                className={
                  state ? `hero-platform-item ${state}` : "hero-platform-item"
                }
              >
                <PlatformFace platform={platform} showLogo />
              </span>
            );
          })}
        </span>
      </span>
    </>
  );
}
