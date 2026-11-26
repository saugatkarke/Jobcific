"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  checkoutNotice,
  needsEntitlementFetch,
  planStatusLabel,
  planSummary,
  toAccountEntitlement,
  type AccountEntitlement,
} from "@/lib/account-entitlement";
import { EXTENSIONS, type ExtensionConnection } from "@/lib/extensions";
import type { PlanPriceIds } from "@/lib/pricing";
import {
  EXTENSION_CONNECT_HREF,
  JOB_BOARD_LINKS,
} from "@/lib/portal-next-steps";
import {
  IconBloom,
  IconCheckCircle,
  IconExternal,
  IconEyeOff,
  IconLogout,
  IconPencil,
  IconScan,
  IconShield,
  IconXCircle,
} from "./icons";
import { AvatarPicker } from "./AvatarPicker";
import { ExtensionConnectedSheet } from "./ExtensionConnectedSheet";
import { PlanChangeSheet } from "./PlanChangePanel";
import { ChromeMark } from "./HeroInstallSplit";
import {
  BtnSpinner,
  BusyButton,
  PendingLink,
  usePageShowReset,
} from "./BusyButton";
import { useSession } from "./SessionProvider";
import { Skeleton, SkeletonBlock } from "./Skeleton";
import { UserAvatar, useAvatarColor } from "./UserAvatar";

export type AccountViewer = {
  name: string | null;
  email: string | null;
  avatar: string | null;
  avatarColor?: string | null;
};

type AccountState = {
  ent: AccountEntitlement | null;
  extensionConnected: boolean;
  extensionConnections: ExtensionConnection[];
  notice: string;
  viewer: AccountViewer | null;
  refresh: () => Promise<void>;
};

const AccountContext = createContext<AccountState>({
  ent: null,
  extensionConnected: false,
  extensionConnections: [],
  notice: "",
  viewer: null,
  refresh: async () => {},
});

function useAccount() {
  return useContext(AccountContext);
}

export function useAccountEntitlement() {
  const { ent, refresh } = useAccount();
  return { ent, refresh };
}

async function fetchEntitlement(): Promise<AccountEntitlement> {
  const res = await fetch("/api/me/entitlement", { cache: "no-store" });
  if (!res.ok) throw new Error(`Entitlement request failed: ${res.status}`);
  return toAccountEntitlement((await res.json()) as AccountEntitlement);
}

export function AccountProvider({
  checkoutSuccess,
  extensionConnected = false,
  extensionConnections = [],
  initialEntitlement,
  viewer,
  children,
}: {
  checkoutSuccess: boolean;
  extensionConnected?: boolean;
  extensionConnections?: ExtensionConnection[];
  initialEntitlement: AccountEntitlement | null;
  viewer: AccountViewer | null;
  children: ReactNode;
}) {
  const [ent, setEnt] = useState(initialEntitlement);
  const shouldFetch = needsEntitlementFetch(
    checkoutSuccess,
    initialEntitlement,
  );

  useEffect(() => {
    if (!shouldFetch) return;
    let cancelled = false;
    let retry: number | undefined;
    async function load(attempt = 0) {
      try {
        const data = await fetchEntitlement();
        if (cancelled) return;
        setEnt(data);
        if (checkoutSuccess && data.plan !== "pro" && attempt < 6) {
          retry = window.setTimeout(() => load(attempt + 1), 1500);
        }
      } catch {
        if (!cancelled) {
          setEnt((current) => current ?? { plan: "free", status: "none" });
        }
      }
    }
    load();
    return () => {
      cancelled = true;
      window.clearTimeout(retry);
    };
  }, [checkoutSuccess, shouldFetch]);

  async function refresh() {
    try {
      setEnt(await fetchEntitlement());
    } catch (error) {
      console.error("Could not refresh the plan", error);
    }
  }

  return (
    <AccountContext.Provider
      value={{
        ent,
        extensionConnected,
        extensionConnections,
        notice: checkoutNotice(checkoutSuccess, ent),
        viewer,
        refresh,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

function useViewer() {
  const session = useSession();
  const { viewer } = useAccount();
  return {
    name: viewer?.name || session.name,
    email: viewer?.email || session.email,
    avatar: session.avatar || viewer?.avatar || null,
    loading: !viewer && session.loading,
  };
}

function DashboardCard({
  title,
  children,
}: {
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-white p-5">
      <h3 className="text-sm font-medium text-[var(--muted)]">{title}</h3>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export function AccountWelcome() {
  const { name, email, loading } = useViewer();
  const label = name || email;

  return (
    <div className="mt-6 flex items-center gap-3">
      <span className="inline-block origin-[70%_80%] animate-[wave_1.5s_ease-in-out]">
        👋
      </span>
      <p className="text-lg font-medium text-[var(--muted)]">
        {label ? (
          `Welcome back, ${label}`
        ) : loading ? (
          <>
            Welcome back, <Skeleton>your name</Skeleton>
          </>
        ) : (
          "Welcome back"
        )}
      </p>
    </div>
  );
}

export function AccountPlanCard({
  priceIds,
  openChangePlan = false,
}: {
  priceIds: PlanPriceIds;
  openChangePlan?: boolean;
}) {
  const { ent, notice, viewer } = useAccount();
  const [changingPlan, setChangingPlan] = useState(openChangePlan);
  const { signOut, signingOut, setAvatar } = useSession();
  const { name, email, avatar, loading } = useViewer();
  const avatarColor = useAvatarColor(
    avatar,
    viewer?.avatar === avatar ? (viewer?.avatarColor ?? null) : null,
  );
  const [picking, setPicking] = useState(false);
  const [openingBilling, setOpeningBilling] = useState(false);
  const [portalError, setPortalError] = useState("");
  usePageShowReset(setOpeningBilling);
  const [avatarReplay, setAvatarReplay] = useState(0);
  const [avatarLocked, setAvatarLocked] = useState(false);

  useEffect(() => {
    if (!avatarLocked) return;
    const timer = window.setTimeout(() => setAvatarLocked(false), 3000);
    return () => window.clearTimeout(timer);
  }, [avatarLocked]);

  async function manageBilling() {
    setPortalError("");
    setOpeningBilling(true);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setPortalError("No billing customer yet. Upgrade first.");
        setOpeningBilling(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setPortalError("Could not open billing. Try again.");
      setOpeningBilling(false);
    }
  }

  if (!ent) return <AccountPlanCardSkeleton />;

  const isPro = ent.plan === "pro";
  const status = ent.status && ent.status !== "none" ? ent.status : "active";

  return (
    <div>
      <div
        className={`plan-card-stack ${isPro ? "plan-card-stack-pro" : "plan-card-stack-free"}`}
      >
        <div
          className={isPro ? "plan-card-pro" : "plan-card-free"}
          onMouseEnter={() => setAvatarReplay((count) => count + 1)}
        >
          {isPro ? <PlanAurora /> : null}
          <div className="plan-card-head">
            <div className="plan-card-identity">
              <div className="plan-card-avatar">
                {loading && !avatar ? (
                  <SkeletonBlock className="h-14 w-14 shrink-0 rounded-full" />
                ) : (
                  <UserAvatar
                    src={avatar}
                    size={56}
                    motion="once"
                    replay={avatarReplay}
                  />
                )}
                {isPro ? (
                  <button
                    type="button"
                    className="plan-card-avatar-edit"
                    onClick={() => setPicking((open) => !open)}
                    aria-expanded={picking}
                    aria-label="Edit avatar"
                    title="Edit avatar"
                  >
                    <IconPencil className="h-3 w-3 shrink-0" />
                    Avatar
                  </button>
                ) : (
                  <button
                    type="button"
                    className="plan-card-avatar-edit"
                    onClick={() => setAvatarLocked(true)}
                    data-locked={avatarLocked || undefined}
                    title="Upgrade to Pro to edit"
                    aria-live="polite"
                  >
                    {avatarLocked ? (
                      "Upgrade to Pro to edit"
                    ) : (
                      <>
                        <IconPencil className="h-3 w-3 shrink-0" />
                        Avatar
                      </>
                    )}
                  </button>
                )}
              </div>
              <div className="plan-card-who">
                {name ? <p className="plan-card-name">{name}</p> : null}
                <div className="plan-card-email-row">
                  {email ? (
                    <p className="plan-card-email">{email}</p>
                  ) : loading ? (
                    <p className="plan-card-email">
                      <Skeleton>name@example.com</Skeleton>
                    </p>
                  ) : null}
                  <button
                    type="button"
                    className="plan-card-signout"
                    onClick={signOut}
                    disabled={signingOut}
                    aria-busy={signingOut || undefined}
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    {signingOut ? (
                      <BtnSpinner size="0.875rem" />
                    ) : (
                      <IconLogout className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <p className="plan-card-title">
                  {isPro ? "You're a PRO" : "Being Free"}
                </p>
              </div>
            </div>
            <div className="plan-card-side">
              <span className="plan-card-status">
                {isPro ? (
                  <IconBloom
                    className="plan-card-bloom"
                    gradientId="plan-status-bloom"
                  />
                ) : (
                  <span className="plan-card-dot" aria-hidden />
                )}
                {planStatusLabel(ent)}
              </span>
              {isPro ? null : (
                <PendingLink
                  href="/pricing"
                  className="btn-primary"
                  pendingLabel="Upgrading..."
                >
                  Upgrade to Pro
                </PendingLink>
              )}
            </div>
          </div>
          {isPro ? (
            <div className="plan-card-actions">
              {ent.planId ? (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setChangingPlan(true)}
                  aria-haspopup="dialog"
                  aria-expanded={changingPlan}
                >
                  Change plan
                </button>
              ) : null}
              <BusyButton
                type="button"
                className="btn-secondary"
                busy={openingBilling}
                busyLabel="Opening billing..."
                onClick={manageBilling}
              >
                Manage billing
              </BusyButton>
            </div>
          ) : null}
          {notice ? <p className="plan-card-copy">{notice}</p> : null}
        </div>
        {isPro ? (
          <p
            className="plan-card-tray"
            style={
              avatarColor
                ? ({ "--plan-tray-color": avatarColor } as CSSProperties)
                : undefined
            }
          >
            <IconShield className="h-3.5 w-3.5 shrink-0" />
            {`${planSummary(ent) || "Pro"} is ${status} on this account.`}
          </p>
        ) : null}
      </div>
      {portalError ? (
        <p className="mt-3 text-sm text-red-400">{portalError}</p>
      ) : null}
      {isPro && picking ? (
        <AvatarPicker
          current={avatar}
          onSaved={(url) => {
            setAvatar(url);
            setPicking(false);
          }}
          onCancel={() => setPicking(false)}
        />
      ) : null}
      {isPro && ent.planId ? (
        <PlanChangeSheet
          open={changingPlan}
          onClose={() => setChangingPlan(false)}
          priceIds={priceIds}
        />
      ) : null}
    </div>
  );
}

function PlanAurora() {
  return (
    <div className="plan-aurora" aria-hidden>
      <span className="plan-aurora-wave plan-aurora-wave-1" />
      <span className="plan-aurora-wave plan-aurora-wave-2" />
      <span className="plan-aurora-wave plan-aurora-wave-3" />
    </div>
  );
}

function AccountPlanCardSkeleton() {
  return (
    <div className="plan-card-stack" aria-busy="true">
      <div className="plan-card-free">
        <span className="sr-only">Loading your plan</span>
        <div className="plan-card-head">
          <div className="plan-card-identity">
            <div className="plan-card-avatar">
              <SkeletonBlock className="h-14 w-14 shrink-0 rounded-full" />
              <span className="plan-card-avatar-edit skeleton" aria-hidden>
                Avatar
              </span>
            </div>
            <div className="plan-card-who">
              <p className="plan-card-name">
                <Skeleton>Your name</Skeleton>
              </p>
              <div className="plan-card-email-row">
                <p className="plan-card-email">
                  <Skeleton>name@example.com</Skeleton>
                </p>
                <SkeletonBlock className="h-6 w-6 shrink-0" />
              </div>
              <p className="plan-card-title">
                <Skeleton>Being Free</Skeleton>
              </p>
            </div>
          </div>
          <div className="plan-card-side">
            <span className="plan-card-status">
              <IconBloom
                className="plan-card-bloom"
                gradientId="plan-status-bloom-loading"
              />
              <Skeleton>current</Skeleton>
            </span>
            <span className="btn-primary skeleton skeleton-block" aria-hidden>
              Upgrade to Pro
            </span>
          </div>
        </div>
      </div>
      <p className="plan-card-tray">
        <SkeletonBlock className="h-3.5 w-3.5 shrink-0" />
        <Skeleton>Free tracking on Indeed, LinkedIn, and Seek.</Skeleton>
      </p>
    </div>
  );
}

export function AccountExtensionCard() {
  const { ent, extensionConnections } = useAccount();
  const isFree = ent?.plan === "free";
  const anyConnected = extensionConnections.length > 0;

  return (
    <DashboardCard title="Chrome extension">
      <p className="text-sm">
        Connect this account so Pro status syncs into your Jobcific
        extensions. One click links every extension installed in this Chrome
        profile.
      </p>
      <ul className="mt-4 divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)]">
        {EXTENSIONS.map((ext) => {
          const connection = extensionConnections.find(
            (item) => item.client === ext.client,
          );
          if (!connection && !ext.cwsUrl) return null;
          return (
            <li
              key={ext.client}
              className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
            >
              <span className="flex items-center gap-2.5 font-medium">
                <span
                  aria-hidden
                  className={`h-2 w-2 rounded-full ${connection ? "bg-[var(--mint)]" : "bg-neutral-300"}`}
                />
                {ext.name}
              </span>
              {connection ? (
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
                  Not connected yet
                  {ext.cwsUrl ? (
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
      <div className="mt-4">
        <PendingLink
          href={EXTENSION_CONNECT_HREF}
          reloadDocument
          className={isFree ? "btn-secondary" : "btn-primary"}
          pendingLabel="Connecting..."
        >
          {ent?.plan === "pro" ? <ChromeMark /> : null}
          {anyConnected ? "Reconnect extension" : "Connect extension"}
        </PendingLink>
      </div>
      <p className="mt-5 text-sm text-[var(--muted)]">
        Then search as usual on Indeed, LinkedIn, Seek Australia, or Seek New Zealand.
      </p>
      <ul className="mt-3 space-y-2">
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
    </DashboardCard>
  );
}

const FREE_UNAVAILABLE = ["Hide / Unhide job cards", "ATS score results"];

export function AccountClient() {
  const { ent, extensionConnected, extensionConnections } = useAccount();
  const isPro = ent?.plan === "pro";

  return (
    <div className="space-y-8">
      <ExtensionConnectedSheet
        open={extensionConnected}
        connections={extensionConnections}
      />
      <AccountExtensionCard />

      {/* What you get */}
      <DashboardCard
        title={
          ent ? (
            isPro ? "Core Features" : "Free features"
          ) : (
            <Skeleton>Free features</Skeleton>
          )
        }
      >
        <ul className="space-y-2.5">
          {ent && !isPro
            ? FREE_UNAVAILABLE.map((feature) => (
                <li
                  key={feature}
                  className="flex items-center gap-2.5 text-sm text-[var(--muted)]"
                >
                  <IconXCircle className="h-4 w-4 text-red-600" />
                  <span>{feature}</span>
                </li>
              ))
            : null}
          <li className="flex items-center gap-2.5 text-sm">
            <IconCheckCircle className="h-4 w-4 text-[var(--mint)]" />
            <span>Job metrics and tracking</span>
          </li>
          <li className="flex items-center gap-2.5 text-sm">
            <IconCheckCircle className="h-4 w-4 text-[var(--mint)]" />
            <span>Copy JD and Save to board</span>
          </li>
          <li className="flex items-center gap-2.5 text-sm">
            <IconCheckCircle className="h-4 w-4 text-[var(--mint)]" />
            <span>Local Kanban board</span>
          </li>
          {isPro ? (
            <>
              <li className="flex items-center gap-2.5 text-sm">
                <IconEyeOff className="h-4 w-4 text-[var(--mint)]" />
                <span>Hide / Unhide job cards</span>
              </li>
              <li className="flex items-center gap-2.5 text-sm">
                <IconScan className="h-4 w-4 text-[var(--mint)]" />
                <span>ATS score results</span>
              </li>
            </>
          ) : !ent ? (
            <>
              <li className="flex items-center gap-2.5 text-sm">
                <SkeletonBlock className="h-4 w-4" />
                <Skeleton>Hide / Unhide job cards</Skeleton>
              </li>
              <li className="flex items-center gap-2.5 text-sm">
                <SkeletonBlock className="h-4 w-4" />
                <Skeleton>ATS score results</Skeleton>
              </li>
            </>
          ) : null}
        </ul>
      </DashboardCard>
    </div>
  );
}
