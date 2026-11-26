"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { EXTENSIONS, type ExtensionConnection } from "@/lib/extensions";
import { JOB_BOARD_LINKS } from "@/lib/portal-next-steps";
import { IconClose, IconExternal } from "./icons";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const noopSubscribe = () => () => {};

export function ExtensionConnectedSheet({
  open,
  connections,
}: {
  open: boolean;
  connections: ExtensionConnection[];
}) {
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [rendered, setRendered] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const visible = open && !dismissed;
  if (visible && !rendered) setRendered(true);
  if (!isClient || !rendered) return null;
  return createPortal(
    <SheetFrame
      closing={!visible}
      connections={connections}
      onClose={() => setDismissed(true)}
      onClosed={() => setRendered(false)}
    />,
    document.body,
  );
}

function SheetFrame({
  closing,
  connections,
  onClose,
  onClosed,
}: {
  closing: boolean;
  connections: ExtensionConnection[];
  onClose: () => void;
  onClosed: () => void;
}) {
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    sheet.current?.focus();
    return () => {
      root.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !sheet.current) return;
      const items = [...sheet.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="plan-sheet-root" data-state={closing ? "closed" : "open"}>
      <div className="plan-sheet-backdrop" aria-hidden onClick={onClose} />
      <div
        ref={sheet}
        className="plan-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="extension-connected-title"
        tabIndex={-1}
        onAnimationEnd={(event) => {
          if (closing && event.target === event.currentTarget) onClosed();
        }}
      >
        <div className="plan-sheet-grabber" aria-hidden />
        <div className="plan-sheet-head">
          <h2
            id="extension-connected-title"
            className="text-xl font-semibold tracking-tight"
          >
            Extension connected
          </h2>
          <button
            type="button"
            className="plan-sheet-close"
            onClick={onClose}
            aria-label="Close"
            title="Close"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>
        <SheetBody connections={connections} onClose={onClose} />
      </div>
    </div>
  );
}

function SheetBody({
  connections,
  onClose,
}: {
  connections: ExtensionConnection[];
  onClose: () => void;
}) {
  return (
    <div>
      <p className="text-sm">
        {connections.length > 0
          ? "These Jobcific extensions are linked to this account."
          : "Your Jobcific extension is linked to this account."}
      </p>
      {connections.length > 0 ? (
        <ul className="mt-4 divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)]">
          {EXTENSIONS.map((ext) => {
            const connection = connections.find(
              (item) => item.client === ext.client,
            );
            if (!connection) return null;
            return (
              <li
                key={ext.client}
                className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <span
                    aria-hidden
                    className="h-2 w-2 rounded-full bg-[var(--mint)]"
                  />
                  {ext.name}
                </span>
                <span className="text-right">
                  <span className="font-medium text-emerald-800">Connected</span>
                  <span aria-hidden className="mx-2 text-[var(--muted)]">
                    ·
                  </span>
                  <span className="text-[var(--muted)]">
                    {connection.syncedLabel}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}
      <p
        role="status"
        className="mt-4 rounded-[4px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950"
      >
        Refresh any open Indeed, LinkedIn, or Seek tab to start using Pro features.
      </p>
      <ul className="mt-4 space-y-2">
        {JOB_BOARD_LINKS.map((board) => (
          <li key={board.href}>
            <a
              href={board.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-2xl border border-[var(--line)] px-3 py-2.5 text-sm font-medium hover:bg-neutral-50"
            >
              {board.label}
              <IconExternal className="h-3.5 w-3.5 text-[var(--muted)]" />
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <button
          type="button"
          className="btn-primary plan-sheet-cta w-full"
          onClick={onClose}
        >
          Got it
        </button>
      </div>
    </div>
  );
}
