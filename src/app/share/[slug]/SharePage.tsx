"use client";

import { PageLoader } from "@/components/ui/page-loader";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  Check,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  Lightbulb,
  Lock,
  Sparkles,
  Download,
} from "@/components/ui/gemini-icons";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { ExperimentReportView } from "@/components/app/experiments/ExperimentReport";

type Item = {
  id: string;
  kind: string;
  title: string | null;
  description: string | null;
  snapshot: any;
};

type ShareInfo = {
  id: string;
  title: string;
  clientName?: string | null;
  clientEmail?: string | null;
  allowComments?: boolean;
  allowApprovals?: boolean;
  allowDownload?: boolean;
  branding?: Record<string, any>;
  workspaceName?: string;
  expiresAt?: string | null;
  passwordRequired?: boolean;
};

type PortalEvent = {
  id: string;
  item_id: string | null;
  kind: string;
  body: string | null;
  actor_name: string | null;
  actor_type: "client" | "team";
  marketer_decision?: string;
  created_at: string;
};

const EVENT_LABEL: Record<string, string> = {
  approved: "Approved",
  rejected: "Rejected",
  requested_changes: "Asked for changes",
  suggested: "Suggestion",
  commented: "Comment",
  replied: "Reply",
};

/** The latest approval-type decision the client made on each item. */
function decisionsByItem(events: PortalEvent[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of events) {
    if (!e.item_id || e.actor_type !== "client") continue;
    if (e.kind === "approved" || e.kind === "rejected" || e.kind === "requested_changes") {
      out[e.item_id] = e.kind;
    }
  }
  return out;
}

function shortDateTime(value: string): string {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** A share's accent is member-supplied: only a plain hex colour is used. */
function safeAccent(value: unknown): string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : "hsl(var(--primary))";
}

export function FullPage({
  title,
  body,
  onRetry,
}: {
  title: string;
  body: string;
  onRetry?: () => void;
}) {
  return (
    <div className="min-h-dvh bg-background grid place-items-center px-4">
      <div className="ds-enter flex max-w-md flex-col items-center space-y-3 text-center">
        <Logo height={48} />
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-muted-foreground">{body}</p>
        {onRetry && (
          <Button className="min-h-11" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

function SharePage() {
  const { slug } = useParams<{ slug: string }>();
  const [token, setToken] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [pwInput, setPwInput] = useState<string>("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [share, setShare] = useState<ShareInfo | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [events, setEvents] = useState<PortalEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [identity, setIdentity] = useState<{ name: string; email: string }>({
    name: "",
    email: "",
  });
  const [identityLocked, setIdentityLocked] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const load = async (t: string, pw?: string, quiet = false) => {
    // Unlocking keeps the password form on screen, so no full-page loader.
    if (!quiet) setLoading(true);
    setError(null);
    setCanRetry(false);
    try {
      const qs = new URLSearchParams({ t });
      const res = await fetch(`/api/public/share/${slug}?${qs.toString()}`, {
        headers: pw ? { "X-Share-Password": pw } : undefined,
      });
      if (res.status === 410) {
        const reason = await res.text().catch(() => "");
        setError(
          reason === "Expired"
            ? "This link has expired. Ask the sender for a new one."
            : "This link was turned off. Ask the sender for a new one.",
        );
        return;
      }
      if (res.status === 429) {
        setShare((s) => s ?? { id: "", title: "Protected review", passwordRequired: true });
        setLocked(true);
        setPwError("Too many tries. Wait a few minutes and try again.");
        return;
      }
      if (res.status === 404) {
        setError("This share link doesn't exist.");
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        if (data?.passwordRequired) {
          setShare(data.share ?? { id: "", title: "Protected review", passwordRequired: true });
          setLocked(true);
          setPwError(pw ? "Incorrect password" : null);
          return;
        }
        setError("Invalid or missing access token.");
        return;
      }
      if (!res.ok) {
        setError("We couldn't load this page.");
        setCanRetry(true);
        return;
      }
      setShare(data.share);
      setItems(data.items ?? []);
      setEvents(data.events ?? []);
      if (data.locked) {
        setLocked(true);
        return;
      }
      setLocked(false);
      setPwError(null);
      // One "viewed" note per browser session, not one per reload.
      let seen = false;
      try {
        seen = sessionStorage.getItem(`share:viewed:${slug}`) === "1";
        sessionStorage.setItem(`share:viewed:${slug}`, "1");
      } catch {}
      if (!seen) {
        fetch(`/api/public/share/${slug}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: t, kind: "viewed", password: pw }),
        }).catch(() => {});
      }
    } catch {
      setError("We couldn't load this page. Check your connection and try again.");
      setCanRetry(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const t = url.searchParams.get("t") ?? "";
    setToken(t);

    try {
      const saved = localStorage.getItem(`share:identity:${slug}`);
      if (saved) {
        const p = JSON.parse(saved);
        setIdentity({ name: p.name ?? "", email: p.email ?? "" });
        // Email is optional, so a saved name is enough to skip the question.
        setIdentityLocked(!!(typeof p.name === "string" && p.name.trim()));
      }
      const savedPw = sessionStorage.getItem(`share:pw:${slug}`) ?? "";
      if (savedPw) setPassword(savedPw);
      load(t, savedPw || undefined);
    } catch {
      load(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Pick up replies from the team while the page is open. Quiet: no loader,
  // and ?refresh=1 so it doesn't count as another view.
  const refreshThread = useCallback(async () => {
    if (!token) return;
    try {
      const qs = new URLSearchParams({ t: token, refresh: "1" });
      const res = await fetch(`/api/public/share/${slug}?${qs.toString()}`, {
        headers: password ? { "X-Share-Password": password } : undefined,
      });
      if (res.status === 410) {
        setError("This link is no longer active.");
        return;
      }
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data && !data.locked && Array.isArray(data.events)) {
        setEvents(data.events);
        // Picture links last an hour; a long-open page gets fresh ones.
        if (Array.isArray(data.items)) setItems(data.items);
      }
    } catch {}
  }, [password, slug, token]);

  const pollRef = useRef(refreshThread);
  useEffect(() => {
    pollRef.current = refreshThread;
  }, [refreshThread]);
  const unlocked = !!share && !locked && !loading && !error;
  useEffect(() => {
    if (!unlocked) return;
    const id = window.setInterval(() => {
      if (!document.hidden) void pollRef.current();
    }, 30_000);
    const onVisible = () => {
      if (!document.hidden) void pollRef.current();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [unlocked]);

  const itemDecisions = useMemo(() => decisionsByItem(events), [events]);
  const itemTitles = useMemo(
    () => Object.fromEntries(items.map((i) => [i.id, i.title ?? "Item"])),
    [items],
  );

  const submitPassword = async () => {
    if (unlocking) return;
    const pw = pwInput.trim();
    if (!pw) {
      setPwError("Enter the password");
      return;
    }
    setPassword(pw);
    try {
      sessionStorage.setItem(`share:pw:${slug}`, pw);
    } catch {}
    setUnlocking(true);
    await load(token, pw, true);
    setUnlocking(false);
  };

  const saveIdentity = () => {
    if (!identity.name.trim()) {
      toast.error("Please enter your name");
      return;
    }
    // The server refuses every message that carries a broken email.
    const email = identity.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) {
      toast.error("Check your email, or leave it empty");
      return;
    }
    const next = { name: identity.name.trim(), email };
    setIdentity(next);
    try {
      localStorage.setItem(`share:identity:${slug}`, JSON.stringify(next));
    } catch {}
    setIdentityLocked(true);
    toast.success("Welcome " + identity.name.split(" ")[0]);
  };

  const sendEvent = async (
    kind: string,
    payload: { itemId?: string; body?: string } = {},
  ): Promise<boolean> => {
    if (!share) return false;
    if (!identityLocked) {
      toast.error("Add your name first");
      nameRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      nameRef.current?.focus({ preventScroll: true });
      return false;
    }
    try {
      const res = await fetch(`/api/public/share/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          kind,
          itemId: payload.itemId,
          body: payload.body,
          password: password || undefined,
          actorName: identity.name || undefined,
          actorEmail: identity.email || undefined,
        }),
      });
      if (!res.ok) {
        toast.error(
          res.status === 410
            ? "This link is no longer active"
            : res.status === 403
              ? "That isn't allowed on this link"
              : res.status === 429
                ? "Too many messages. Try again in a few minutes."
                : "Couldn't send. Try again.",
        );
        return false;
      }
    } catch {
      toast.error("Couldn't send. Check your connection and try again.");
      return false;
    }
    setEvents((current) => [
      ...current,
      {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        item_id: payload.itemId ?? null,
        kind,
        body: payload.body ?? null,
        actor_name: identity.name || null,
        actor_type: "client",
        created_at: new Date().toISOString(),
      },
    ]);
    toast.success(
      kind === "approved"
        ? "Approved. The team has been told."
        : kind === "rejected"
          ? "Rejection sent"
          : kind === "requested_changes"
            ? "Change request sent"
            : kind === "suggested"
              ? "Suggestion sent"
              : "Comment sent",
    );
    return true;
  };

  if (loading) return <PageLoader label="Loading…" />;
  if (error)
    return (
      <FullPage
        title="Can't open this share"
        body={error}
        onRetry={canRetry ? () => void load(token, password || undefined) : undefined}
      />
    );
  if (!share) return <FullPage title="Not found" body="" />;

  if (locked) {
    return (
      <div className="min-h-dvh bg-background grid place-items-center px-4">
        <form
          className="ds-enter w-full max-w-sm space-y-4 rounded-2xl border border-border/60 bg-card p-6 shadow-sm"
          onSubmit={(e) => {
            e.preventDefault();
            void submitPassword();
          }}
        >
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-muted-foreground" />
            <div className="text-[13px] font-semibold">Password required</div>
          </div>
          <p className="text-[12.5px] text-muted-foreground">
            {share.title
              ? `“${share.title}” is password protected.`
              : "This review link is password protected."}
          </p>
          <Input
            type="password"
            autoFocus
            placeholder="Enter password"
            aria-label="Password"
            maxLength={200}
            className="h-11"
            value={pwInput}
            onChange={(e) => {
              setPwInput(e.target.value);
              setPwError(null);
            }}
          />
          {pwError && (
            <div role="alert" className="text-[12px] text-destructive">
              {pwError}
            </div>
          )}
          <Button type="submit" className="min-h-11 w-full" disabled={unlocking}>
            {unlocking ? "Checking…" : "Unlock"}
          </Button>
        </form>
      </div>
    );
  }

  const accent = safeAccent(share.branding?.accent);

  return (
    <div className="min-h-dvh bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex shrink-0 items-center gap-3">
            <Logo height={32} />
            <span className="hidden text-[11px] uppercase tracking-[0.15em] text-muted-foreground sm:inline">
              Client Review
            </span>
          </div>
          <div className="min-w-0 text-right">
            <div className="truncate text-[12.5px] font-semibold">{share.workspaceName}</div>
            {share.expiresAt && (
              <div className="text-[10.5px] text-muted-foreground">
                Expires {new Date(share.expiresAt).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 px-3 pt-4 pb-[env(safe-area-inset-bottom)] sm:space-y-6 sm:px-4 sm:pt-8">
        {/* Hero */}
        <div
          className="ds-enter break-words rounded-2xl border border-border/60 bg-card p-5 shadow-sm sm:p-8"
          style={{
            background: `linear-gradient(135deg, color-mix(in srgb, ${accent} 10%, transparent), transparent 60%)`,
          }}
        >
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
            <Sparkles className="h-3 w-3" /> For your review
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{share.title}</h1>
          {share.clientName && (
            <p className="mt-2 text-muted-foreground">
              Prepared for <span className="text-foreground">{share.clientName}</span>
            </p>
          )}
        </div>

        {/* Identity gate */}
        {!identityLocked && (
          <form
            noValidate
            className="ds-enter rounded-2xl border border-dashed border-border/70 bg-card/60 p-4 sm:p-5"
            onSubmit={(e) => {
              e.preventDefault();
              saveIdentity();
            }}
          >
            <div className="text-[13px] font-semibold mb-1">Your name</div>
            <div className="text-[12px] text-muted-foreground mb-3">
              So the team knows who is answering.
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              <Input
                ref={nameRef}
                placeholder="Your name"
                aria-label="Your name"
                autoComplete="name"
                maxLength={120}
                className="h-11"
                value={identity.name}
                onChange={(e) => setIdentity((p) => ({ ...p, name: e.target.value }))}
              />
              <Input
                type="email"
                placeholder="Email (optional)"
                aria-label="Email (optional)"
                autoComplete="email"
                maxLength={254}
                className="h-11"
                value={identity.email}
                onChange={(e) => setIdentity((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <Button type="submit" className="mt-3 min-h-11 w-full sm:w-auto">
              Continue
            </Button>
          </form>
        )}

        {/* Items */}
        <div className="space-y-4">
          {items.map((it, idx) => (
            <ItemCard
              key={it.id}
              item={it}
              index={idx}
              allowApprovals={!!share.allowApprovals}
              allowComments={!!share.allowComments}
              allowDownload={!!share.allowDownload}
              decision={itemDecisions[it.id] ?? null}
              onAction={sendEvent}
            />
          ))}
          {items.length === 0 && (
            <div className="rounded-xl border border-dashed border-border/60 py-12 text-center text-muted-foreground">
              Nothing shared yet.
            </div>
          )}
        </div>

        {/* The thread sits under the work, so a phone shows the work first. */}
        {events.length > 0 && (
          <section className="rounded-2xl border border-border/60 bg-card p-4 sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Conversation</h2>
              <span className="text-[11px] text-muted-foreground">
                {events.length} {events.length === 1 ? "message" : "messages"}
              </span>
            </div>
            <div className="space-y-3">
              {events.map((event) => (
                <div
                  key={event.id}
                  className={cn(
                    "break-words rounded-xl px-3.5 py-3 text-[13px]",
                    event.actor_type === "team" ? "bg-secondary" : "bg-primary/10",
                  )}
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10.5px] text-muted-foreground">
                    <span className="min-w-0 truncate font-medium text-foreground">
                      {event.actor_name ?? (event.actor_type === "team" ? "Team" : "Client")}
                    </span>
                    <time className="shrink-0" dateTime={event.created_at}>
                      {shortDateTime(event.created_at)}
                    </time>
                  </div>
                  <EventHeading
                    event={event}
                    itemTitle={event.item_id ? itemTitles[event.item_id] : undefined}
                  />
                  {event.body && <p className="whitespace-pre-wrap">{event.body}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="pt-8 pb-6 text-center text-[11px] text-muted-foreground">
          Made with Mellox AI · Nothing is published until the team confirms.
        </footer>
      </main>
    </div>
  );
}

function ItemCard({
  item,
  index,
  allowApprovals,
  allowComments,
  allowDownload,
  decision,
  onAction,
}: {
  item: Item;
  index: number;
  allowApprovals: boolean;
  allowComments: boolean;
  allowDownload: boolean;
  decision: string | null;
  onAction: (kind: string, p?: { itemId?: string; body?: string }) => Promise<boolean>;
}) {
  const [drawer, setDrawer] = useState<null | "comment" | "changes" | "reject" | "suggest">(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  // What the client decided; a sent answer is added to the thread at once.
  const done = decision;

  const snapshot = item.snapshot || {};
  const body = snapshot.body || snapshot.content || item.description || "";
  const hashtags: string[] = Array.isArray(snapshot.hashtags) ? snapshot.hashtags : [];
  const channel = snapshot.channel;
  const scheduledAt = snapshot.scheduled_at;
  // Stored pictures and video arrive as short-lived links made by the server.
  // Older shares only have the post's own picture address.
  const media: Array<{ url: string; kind: "image" | "video" }> = (
    Array.isArray(snapshot.media) ? snapshot.media : []
  ).filter((m: any) => m && typeof m.url === "string" && /^https:\/\//.test(m.url));
  if (
    !media.length &&
    typeof snapshot.media_url === "string" &&
    /^https:\/\//.test(snapshot.media_url)
  ) {
    media.push({ url: snapshot.media_url, kind: "image" });
  }

  const kindLabel = useMemo(() => {
    switch (item.kind) {
      case "content_item":
        return channel ? `${channel} post` : "Content";
      case "audit":
        return "GEO / AEO audit";
      case "brand_dna":
        return "Brand snapshot";
      case "calendar":
        return "Content calendar";
      case "experiment_report":
        return "Experiment result";
      default:
        return "Note";
    }
  }, [item.kind, channel]);

  const submit = async (kind: string) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    // The Approve button never carries a note meant for another answer.
    const note = kind === "approved" ? undefined : text.trim() || undefined;
    const ok = await onAction(kind, { itemId: item.id, body: note });
    sending.current = false;
    setBusy(false);
    if (!ok) return;
    setText("");
    setDrawer(null);
  };

  const download = () => {
    const tags = hashtags.map((h) => `#${h.replace(/^#/, "")}`).join(" ");
    const text = [item.title, body, tags].filter(Boolean).join("\n\n");
    const href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const name = (item.title || "content")
      .replace(/[^\w\- ]+/g, "")
      .trim()
      .slice(0, 60);
    const a = document.createElement("a");
    a.href = href;
    a.download = `${name || "content"}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(href);
  };

  return (
    <article
      className="ds-enter overflow-hidden break-words rounded-2xl border border-border/60 bg-card"
      style={{ animationDelay: `${Math.min(index, 5) * 40}ms`, animationFillMode: "backwards" }}
    >
      <div className="px-4 sm:px-6 pt-5 pb-3 border-b border-border/40">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <span className="text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
            {kindLabel}
          </span>
          {scheduledAt && (
            <span className="text-[10.5px] text-muted-foreground">
              {shortDateTime(scheduledAt)}
            </span>
          )}
        </div>
        {item.title && <h2 className="text-[16px] font-semibold tracking-tight">{item.title}</h2>}
      </div>

      {item.kind === "experiment_report" ? (
        <div className="px-4 sm:px-6 py-4">
          {snapshot.unavailable || !snapshot.name ? (
            <p className="text-[14px] text-muted-foreground">
              This result isn't available any more.
            </p>
          ) : (
            <ExperimentReportView report={snapshot} />
          )}
        </div>
      ) : (
        <div className="px-4 sm:px-6 py-4 text-[14px] leading-relaxed whitespace-pre-wrap">
          {body || <span className="text-muted-foreground italic">No content body</span>}
        </div>
      )}

      {hashtags.length > 0 && (
        <div className="px-4 sm:px-6 pb-3 flex flex-wrap gap-1.5">
          {hashtags.map((h) => (
            <span key={h} className="text-[11px] text-muted-foreground">
              #{h.replace(/^#/, "")}
            </span>
          ))}
        </div>
      )}

      {media.length > 0 && (
        <div
          className={cn(
            "px-4 pb-4 sm:px-6",
            media.length > 1 && "flex snap-x gap-2 overflow-x-auto",
          )}
        >
          {media.map((m, i) =>
            m.kind === "video" ? (
              <video
                key={m.url}
                src={m.url}
                controls
                playsInline
                preload="metadata"
                className={cn(
                  "max-h-[70dvh] rounded-xl bg-black",
                  media.length > 1 ? "w-[85%] shrink-0 snap-center" : "w-full",
                )}
              />
            ) : (
              <img
                key={m.url}
                src={m.url}
                alt={media.length > 1 ? `Slide ${i + 1} of ${media.length}` : ""}
                loading="lazy"
                className={cn(
                  "rounded-xl border border-border/50 object-contain",
                  media.length > 1
                    ? "h-[min(340px,60dvh)] w-auto max-w-[85%] shrink-0 snap-center"
                    : "max-h-[min(520px,70dvh)] w-full bg-secondary/40",
                )}
              />
            ),
          )}
        </div>
      )}

      {/* Action bar */}
      <div className="border-t border-border/40 bg-secondary/30 px-3 sm:px-4 py-2.5 flex flex-wrap items-center gap-1.5">
        {allowApprovals && (
          <>
            <ActionButton
              icon={ThumbsUp}
              label={done === "approved" ? "Approved" : "Approve"}
              variant="success"
              onClick={() => submit("approved")}
              disabled={busy || done === "approved"}
            />
            <ActionButton
              icon={MessageSquare}
              label="Request changes"
              onClick={() => setDrawer("changes")}
            />
            <ActionButton
              icon={ThumbsDown}
              label="Reject"
              variant="danger"
              onClick={() => setDrawer("reject")}
            />
          </>
        )}
        <ActionButton icon={Lightbulb} label="Suggest" onClick={() => setDrawer("suggest")} />
        {allowComments && (
          <ActionButton icon={MessageSquare} label="Comment" onClick={() => setDrawer("comment")} />
        )}
        {allowDownload && <ActionButton icon={Download} label="Download text" onClick={download} />}
        {allowDownload &&
          media.map((m, i) => (
            <a
              key={m.url}
              href={m.url}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border/70 bg-background px-3.5 py-1.5 text-[12.5px] font-medium transition hover:border-foreground/30 hover:bg-card sm:min-h-8"
            >
              <Download className="h-3.5 w-3.5" />
              {m.kind === "video" ? "Video" : "Picture"}
              {media.length > 1 ? ` ${i + 1}` : ""}
            </a>
          ))}
      </div>

      {drawer && (
        <div className="ds-enter border-t border-border/40 bg-background">
          <div className="px-4 sm:px-5 py-3 space-y-2">
            <div className="text-[11.5px] uppercase tracking-[0.08em] text-muted-foreground">
              {drawer === "changes"
                ? "What changes would you like?"
                : drawer === "reject"
                  ? "Why are you rejecting this?"
                  : drawer === "suggest"
                    ? "Your suggestion"
                    : "Add a comment"}
            </div>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Write it here"
              aria-label="Your message"
              maxLength={4000}
              autoFocus
            />
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="min-h-10 sm:min-h-8"
                onClick={() => {
                  setDrawer(null);
                  setText("");
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="min-h-10 sm:min-h-8"
                onClick={() =>
                  submit(
                    drawer === "changes"
                      ? "requested_changes"
                      : drawer === "reject"
                        ? "rejected"
                        : drawer === "suggest"
                          ? "suggested"
                          : "commented",
                  )
                }
                disabled={busy || !text.trim()}
              >
                {busy ? "Sending…" : "Send"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {done && (
        <div
          className={cn(
            "px-5 py-2 text-[12px] flex items-center gap-1.5",
            done === "approved"
              ? "text-success"
              : done === "rejected"
                ? "text-destructive"
                : "text-foreground",
          )}
        >
          <Check className="h-3.5 w-3.5" />
          {done === "approved"
            ? "You approved this."
            : done === "rejected"
              ? "You rejected this."
              : "You asked for changes."}
        </div>
      )}
    </article>
  );
}

function EventHeading({ event, itemTitle }: { event: PortalEvent; itemTitle?: string }) {
  const plain = event.kind === "commented" || event.kind === "replied";
  const label = plain ? null : (EVENT_LABEL[event.kind] ?? event.kind.replaceAll("_", " "));
  const text = [label, itemTitle].filter(Boolean).join(" · ");
  if (!text) return null;
  return <div className="mb-0.5 text-[11px] font-medium text-muted-foreground">{text}</div>;
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  variant,
}: {
  icon: any;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: "success" | "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-full border bg-background px-3.5 py-1.5 text-[12.5px] font-medium transition disabled:opacity-50 sm:min-h-8",
        "border-border/70 hover:border-foreground/30 hover:bg-card",
        variant === "success" && "hover:border-success-border hover:text-success",
        variant === "danger" && "hover:border-danger-border hover:text-danger",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

export default SharePage;
