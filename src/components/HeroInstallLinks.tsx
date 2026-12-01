"use client";

import Image from "next/image";
import type { MouseEvent } from "react";

const STORES = [
  {
    name: "Indeed",
    src: "/Logos/Indeed-chrome-extension-logo-white.png",
    width: 499,
    height: 499,
  },
  {
    name: "LinkedIn",
    src: "/Logos/Jobcific_for_linkedin_chrome_extension_white_bg.png",
    width: 528,
    height: 528,
  },
  {
    name: "Seek",
    src: "/Logos/job_tracker_logo_linkedin_au_nz.png",
    width: 819,
    height: 715,
  },
] as const;

type HeroInstallLinksProps = {
  indeedUrl: string;
  linkedinUrl: string;
  seekUrl: string;
};

const TICK_MS = 460;

function openStore(event: MouseEvent<HTMLAnchorElement>) {
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  ) {
    return;
  }

  event.preventDefault();
  const link = event.currentTarget;
  if (link.dataset.leaving === "1") return;

  link.dataset.leaving = "1";
  link.querySelector(".hero-store-plus")?.classList.add("is-ticked");

  const href = link.href;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.setTimeout(() => {
    window.location.assign(href);
  }, reduce ? 0 : TICK_MS);
}

export function HeroInstallLinks({
  indeedUrl,
  linkedinUrl,
  seekUrl,
}: HeroInstallLinksProps) {
  const hrefs = {
    Indeed: indeedUrl,
    LinkedIn: linkedinUrl,
    Seek: seekUrl,
  };

  return (
    <div className="hero-store">
      <table className="hero-store-table">
        <tbody>
          <tr>
            {STORES.map((store) => (
              <td key={store.name}>
                <a
                  href={hrefs[store.name]}
                  className="hero-store-link"
                  aria-label={`Install for ${store.name}`}
                  onClick={openStore}
                >
                  <span className="hero-store-mark">
                    <Image
                      src={store.src}
                      alt=""
                      width={store.width}
                      height={store.height}
                      unoptimized
                    />
                  </span>
                  <span className="hero-store-name">
                    {store.name}
                    <span className="hero-store-plus" aria-hidden="true">
                      <svg viewBox="0 0 16 16" fill="none">
                        <path
                          className="hero-store-plus-mark"
                          d="M8 4.25v7.5M4.25 8h7.5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                        <path
                          className="hero-store-tick"
                          d="M4.7 8.15 7.05 10.5 11.35 5.65"
                          pathLength={1}
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </span>
                </a>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
