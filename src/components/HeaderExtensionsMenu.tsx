"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import {
  EXTENSIONS,
  isExtensionClient,
  type ExtensionConnection,
} from "@/lib/extensions";
import { EXTENSION_CONNECT_HREF } from "@/lib/portal-next-steps";
import { PendingLink } from "./BusyButton";
import { IconChevronDown } from "./icons";

export function readExtensionConnections(value: unknown): ExtensionConnection[] {
  if (!value || typeof value !== "object") return [];
  const list = (value as { connections?: unknown }).connections;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const result: ExtensionConnection[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const client = (item as { client?: unknown }).client;
    const syncedLabel = (item as { syncedLabel?: unknown }).syncedLabel;
    if (!isExtensionClient(client) || typeof syncedLabel !== "string") continue;
    if (seen.has(client)) continue;
    seen.add(client);
    result.push({ client, syncedLabel });
  }
  return result;
}

export function HeaderExtensionsMenu({
  align,
  compact = false,
  className = "",
}: {
  align: "start" | "end";
  compact?: boolean;
  className?: string;
}) {
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const pointerInside = useRef(false);
  const [open, setOpen] = useState(false);
  const [connections, setConnections] = useState<ExtensionConnection[] | null>(
    null,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || connections || failed) return;
    let cancelled = false;
    fetch("/api/me/extensions")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load extension connections");
        return response.json() as Promise<unknown>;
      })
      .then((body) => {
        if (!cancelled) setConnections(readExtensionConnections(body));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, connections, failed]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    }
    function onPointerDown(event: PointerEvent) {
      if (event.pointerType === "mouse") return;
      const target = event.target;
      if (target instanceof Node && root.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    };
  }, []);

  function clearClose() {
    if (closeTimer.current === null) return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  function scheduleClose() {
    clearClose();
    closeTimer.current = window.setTimeout(() => {
      if (root.current?.contains(document.activeElement)) return;
      setOpen(false);
    }, 140);
  }

  const anyConnected = connections === null || connections.length > 0;

  return (
    <div
      ref={root}
      className={`header-extensions ${className}`.trim()}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        pointerInside.current = true;
        clearClose();
        setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        pointerInside.current = false;
        scheduleClose();
      }}
      onFocus={() => {
        clearClose();
        setOpen(true);
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        setOpen(false);
      }}
    >
      <button
        type="button"
        className={`header-extensions-trigger${compact ? " is-compact" : ""}`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={compact ? "Extension status" : undefined}
        onClick={() => {
          setOpen((value) => (value && pointerInside.current ? value : !value));
        }}
      >
        <Image
          src="/chrome_logo.webp"
          alt=""
          width={16}
          height={16}
          className="header-extensions-chrome"
        />
        {compact ? (
          <span className="sr-only">Extension status</span>
        ) : (
          "Extension status"
        )}
        {compact ? null : (
          <IconChevronDown className="header-extensions-chevron" />
        )}
      </button>
      <div
        id={panelId}
        className={`header-extensions-panel ${align === "end" ? "is-end" : "is-start"}`}
        hidden={!open}
        role="region"
        aria-label="Extension connections"
      >
        <div className="header-extensions-card">
          {failed ? (
            <p role="status" className="mb-3 text-sm text-[var(--muted)]">
              Could not load connection status.
            </p>
          ) : null}
          <ul className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)]">
            {EXTENSIONS.map((ext) => {
              const connection = connections?.find(
                (item) => item.client === ext.client,
              );
              const checking = connections === null && !failed;
              return (
                <li
                  key={ext.client}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <span
                      aria-hidden
                      className={`h-2 w-2 shrink-0 rounded-full ${connection ? "bg-[var(--mint)]" : "bg-neutral-300"}`}
                    />
                    {ext.name}
                  </span>
                  {checking ? (
                    <span className="text-[var(--muted)]">Checking</span>
                  ) : connection ? (
                    <span className="text-right">
                      <span className="font-medium text-emerald-800">Connected</span>
                      <span aria-hidden className="mx-2 text-[var(--muted)]">
                        ·
                      </span>
                      <span className="text-[var(--muted)]">
                        {connection.syncedLabel}
                      </span>
                    </span>
                  ) : (
                    <span className="text-right text-[var(--muted)]">
                      {failed ? "Status unavailable" : "Not connected yet"}
                      {!failed && ext.cwsUrl ? (
                        <a
                          href={ext.cwsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-2 font-medium text-black hover:underline"
                        >
                          Get extension
                        </a>
                      ) : null}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <PendingLink
            href={EXTENSION_CONNECT_HREF}
            reloadDocument
            pendingLabel="Connecting..."
            className="btn-secondary mt-3 w-full"
          >
            {anyConnected ? "Reconnect extension" : "Connect extension"}
          </PendingLink>
        </div>
      </div>
    </div>
  );
}
