"use client";

// The Mellox chat. Layout: a centered greeting with the message box in the
// middle of the page for a new chat; once a message is sent the box glides to
// the bottom and the conversation fills the space above it.
//
// Control model — nothing opens over the conversation by itself:
//   - "Make me a …" requests (chat-intent.ts) start in the Studio side panel at
//     once and show a live progress card here.
//   - Anything else the reply offers to open is a button under that reply.
//   - Changes to data (memory, drafts, audits) wait for approval.
import { useEntitlements } from "@/lib/billing/use-entitlements";
import { UpgradePrompt } from "@/components/app/billing/UpgradePrompt";
import { addAppEventListener, emitAppEvent, removeAppEventListener } from "@/lib/app-events";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { authedFetch } from "@/lib/authed-fetch";
import { useNavigate } from "@/lib/navigation";
import { campaignsPath, workspacePath } from "@/lib/workspace/paths";
import { useBrainOverview } from "./brain/use-brain";
import { waitingPlace } from "@/lib/pulse/pulse";
import { ArrowDown } from "@/components/icons";
import { toast } from "@/lib/toast";
import {
  classify as classifyAttachment,
  extractAttachment,
  attachmentsToContext,
  maxBytesFor,
  MAX_TOTAL_BYTES,
  type Attachment,
} from "@/lib/file-extract";
import { NextStepSuggestions } from "@/components/app/NextStepSuggestions";
import { ClarifyCard, type ClarifyPayload } from "@/components/app/ClarifyCard";
import { useBrandDna } from "@/hooks/use-brand-dna";
import { buildSmartChatContext } from "@/lib/ai/context-select";
import { useQuery } from "@tanstack/react-query";
import { getAnalyticsChatContext } from "@/lib/analytics.functions";
import { useServerFn } from "@/lib/use-server-fn";
import { useChatPrefs } from "@/hooks/use-chat-prefs";
import {
  startPreviewPlan,
  completePreviewPlan,
  stopPreviewPlan,
  planFromPrompt,
} from "@/lib/preview-stages";
import { detectChatActions, type ChatAction } from "@/lib/chat-actions";
import type { ChatToolCall, ChatToolResult } from "@/lib/chat-tools";
import { SuggestedActions } from "@/components/app/SuggestedActions";
import {
  attachedPhotoChoice,
  detectAttachedClipIntent,
  detectAttachedImageIntent,
  detectCreateIntent,
  detectRepurposeIntent,
} from "@/lib/chat-intent";
import { repurposeSourceFromJob, sourceLabelFor } from "@/lib/studio/repurpose";
import { STUDIO_FORMATS } from "@/lib/studio/formats";
import {
  getStudioState,
  startInBackground,
  subscribe as subscribeStudio,
} from "@/lib/studio/session-store";
import { cn } from "@/lib/utils";
import { ChatComposer, CHAT_MODELS, type ChatComposerHandle } from "./chat/ChatComposer";

import { autopilotPath, useComposerAutopilot } from "./autopilot/composer/useComposerAutopilot";
import { useWorkspacePulse } from "./pulse/use-pulse";
import { useWaitingPosts } from "./approvals/use-waiting-posts";
import type { WaitingPost } from "@/lib/approvals/waiting";
import { openItemOrJob } from "@/hooks/use-studio";
import { WaitingChip } from "./pulse/WaitingChip";
import { ChatGreeting, ChatStarters, type Starter } from "./chat/ChatEmptyState";
import { HomeBento } from "./home/HomeBento";
import { PhoneHome } from "./home/PhoneHome";
import { usePhoneStyle } from "@/lib/mobile/native";
import { HomeAutopilot } from "./autopilot/home/HomeAutopilot";
import { useHomeReport } from "./home/use-home-report";
import { brandInks, homeResults, homeSuggestions, homeIdeas } from "@/lib/home/command-center";
import { cachedIdeas } from "@/lib/studio/idea-cache";
import type { StudioIdea } from "@/lib/studio/ideas";
import { HomeInbox, useInboxWaiting } from "./engage/home/HomeInbox";
import { shouldAskClarify } from "@/lib/chat/clarify-gate";
import { useStartHere } from "./home/use-start-here";
import { useOpenCreate } from "@/components/studio/use-open-create";
import { useComingUp } from "@/components/studio/ComingUpChip";
import { newDeck, readSavedIdeas, readSkippedIdeas } from "@/lib/studio/idea-deck";
import { starterIdeas } from "@/lib/studio/idea-visuals";
import { IdeaSwipeDeck } from "@/components/studio/IdeaSwipeDeck";
import { AssistantMessage, ErrorMessage, NoticeMessage, UserMessage } from "./chat/ChatMessages";
import { ChatOffers } from "./chat/ChatOffers";
import { StudioTaskCard, type StudioTaskPayload } from "./chat/StudioTaskCard";
import { ThinkingIndicator } from "./chat/ThinkingIndicator";
import { replyBrain } from "@/lib/chat/reply-brain";
import { ReplyExtras, ToolActivity } from "./chat/ReplyExtras";
import {
  hasExtras,
  parseReplyExtras,
  type ChatActionView,
  type ChatReplyExtras,
  type ChatStreamEvent,
  type ChatToolActivity,
} from "@/lib/chat/events";
import { findPlace } from "@/lib/chat/places";
import { useAutopilotStatus } from "./autopilot/hooks";
import { useMemoryAvailable } from "./memory/use-memory";
import { getProofEngineStatus } from "@/lib/experiments.functions";
import { ErrorState } from "@/components/ui/empty-state";
import type { MemoryChange } from "@/lib/memory/contracts";

type MsgKind = "text" | "clarify" | "actions" | "notice" | "error" | "studio" | "upgrade";

type Msg = {
  id: string;
  role: "user" | "assistant" | "system";
  kind: MsgKind;
  content: string;
  status?: "sending" | "streaming" | "completed" | "failed" | "cancelled";
  payload?: any;
  /** What a reply carries beside its words: memory changes, buttons (stored on `metadata`). */
  extras?: ChatReplyExtras;
  /** Created in this session (animates in); history rows appear without motion. */
  live?: boolean;
};

type ActionsPayload = {
  offers?: ChatToolCall[];
  suggestions?: ChatToolCall[];
  actions?: ChatAction[];
};

/** Stored rows → messages. Studio cards are stored as kind "progress" with payload.studio. */
function fromRow(row: any): Msg | null {
  if (row.kind === "progress" && row.payload?.studio) {
    return {
      id: row.id,
      role: "assistant",
      kind: "studio",
      content: "",
      payload: row.payload.studio,
    };
  }
  if (row.kind !== "text") return null;
  const extras = row.role === "assistant" ? parseReplyExtras(row.metadata) : {};
  return {
    id: row.id,
    role: row.role,
    kind: "text",
    content: row.content ?? "",
    ...(hasExtras(extras) ? { extras } : {}),
  };
}

function isDesktop() {
  return typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches;
}

/** Resolves with the job id once the session's create request returns (or null after a wait). */
function waitForJobId(sessionId: string, timeoutMs = 12_000): Promise<string | null> {
  return new Promise((resolve) => {
    const read = () => {
      const s = getStudioState().sessions.find((x) => x.id === sessionId);
      if (!s) return { done: true, id: null };
      if (s.job?.id) return { done: true, id: s.job.id };
      if (!s.pendingKey && s.error) return { done: true, id: null };
      return { done: false, id: null };
    };
    const first = read();
    if (first.done) return resolve(first.id);
    let unsub: () => void = () => {};
    const timer = window.setTimeout(() => {
      unsub();
      resolve(null);
    }, timeoutMs);
    unsub = subscribeStudio(() => {
      const r = read();
      if (r.done) {
        window.clearTimeout(timer);
        unsub();
        resolve(r.id);
      }
    }) as () => void;
  });
}

export function ChatPanel({
  workspaceId,
  conversationId = null,
  mobileAccessory,
  chatView = false,
}: {
  workspaceId: string;
  conversationId?: string | null;
  /** Kept for callers; the chat always uses the centered layout. */
  variant?: "rail" | "centered";
  mobileAccessory?: ReactNode;
  /** The Chat entry (`?view=chat`): an empty thread instead of Home's cards. */
  chatView?: boolean;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const [failedTurn, setFailedTurn] = useState<{ role: string; content: string }[] | null>(null);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);
  // Leaving this workspace (the panel is keyed by it) cancels its in-flight reply.
  useEffect(() => () => abortRef.current?.abort(), []);
  const [clarifying, setClarifying] = useState(false);
  const [chosenModel, setModelId] = useState(CHAT_MODELS[0].id);
  // A plan without Pro chat always answers with Flash (a saved choice from an
  // earlier plan never turns into a refused message).
  const billing = useEntitlements();
  const proLocked = billing.data ? !billing.data.features.pro_chat.allowed : false;
  const modelId = proLocked && chosenModel === "mellox-pro" ? CHAT_MODELS[0].id : chosenModel;
  const [siteUrl, setSiteUrl] = useState<string | null>(null);
  const [wsStats, setWsStats] = useState<{
    pending: number;
    scheduled: number;
    published: number;
    recentTitles: string[];
  } | null>(null);
  const [coachSummary, setCoachSummary] = useState<string | null>(null);
  const [competitorSummary, setCompetitorSummary] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<ChatComposerHandle>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);
  const nearBottomRef = useRef(true);
  const lastScrollTopRef = useRef(0);
  // One send at a time: a second Enter before the first reply starts is ignored.
  const sendingRef = useRef(false);
  // The conversation the reply being written belongs to.
  const streamConversationRef = useRef<string | null>(null);
  // Attached files are being added before Studio starts.
  const [preparing, setPreparing] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const [historyAttempt, setHistoryAttempt] = useState(0);

  // Model choice is remembered per browser.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("chat:model");
      if (saved && CHAT_MODELS.some((m) => m.id === saved)) setModelId(saved);
    } catch {
      /* storage unavailable */
    }
  }, []);
  const changeModel = (id: string) => {
    setModelId(id);
    try {
      localStorage.setItem("chat:model", id);
    } catch {
      /* storage unavailable */
    }
  };

  const scrollToLatest = useCallback((behavior: ScrollBehavior = "smooth") => {
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior });
    nearBottomRef.current = true;
    setShowJumpToLatest(false);
  }, []);

  const addFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    const currentTotal = attachments.reduce((s, a) => s + a.size, 0);
    let running = currentTotal;
    const staged: Attachment[] = [];
    for (const f of files) {
      if (f.size > maxBytesFor(f)) {
        toast.error(`${f.name} is too big`, {
          description: `${classifyAttachment(f) === "video" ? "Clips" : "Files"} can be up to ${Math.floor(maxBytesFor(f) / 1024 / 1024)} MB.`,
        });
        continue;
      }
      // Clips go to Studio as footage and are never read into the chat.
      const counted = classifyAttachment(f) === "video" ? 0 : f.size;
      if (running + counted > MAX_TOTAL_BYTES) {
        toast.error("Too many files", { description: "Remove some files and try again." });
        break;
      }
      running += counted;
      staged.push({
        id: crypto.randomUUID(),
        file: f,
        name: f.name,
        size: f.size,
        mime: f.type || "application/octet-stream",
        kind: classifyAttachment(f),
        status: "reading",
      });
    }
    if (!staged.length) return;
    setAttachments((prev) => [...prev, ...staged]);
    for (const att of staged) {
      try {
        const { text, preview } = await extractAttachment(att.file);
        setAttachments((prev) =>
          prev.map((x) => (x.id === att.id ? { ...x, status: "ready", text, preview } : x)),
        );
      } catch (e: any) {
        setAttachments((prev) =>
          prev.map((x) =>
            x.id === att.id ? { ...x, status: "error", error: e?.message ?? "Failed to read" } : x,
          ),
        );
        toast.error(`Couldn't read ${att.name}`, { description: e?.message });
      }
    }
  };

  const removeAttachment = (id: string) =>
    setAttachments((prev) => prev.filter((a) => a.id !== id));

  const uploadStudioImages = async (images: Attachment[], limit: number): Promise<string[]> => {
    return Promise.all(
      images.slice(0, limit).map(async (attachment) => {
        const params = new URLSearchParams({
          workspaceId,
          requestId: crypto.randomUUID(),
          filename: attachment.name,
        });
        const response = await authedFetch(`/api/assets/upload?${params}`, {
          method: "POST",
          workspaceId,
          headers: { "Content-Type": attachment.mime },
          body: attachment.file,
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result?.asset?.id)
          throw new Error(result?.error ?? `Could not upload ${attachment.name}.`);
        return result.asset.id as string;
      }),
    );
  };

  const navigate = useNavigate();
  const conversationRef = useRef<string | null>(conversationId);
  const preserveMessagesOnRouteRef = useRef(false);
  const skipNextHistoryLoadRef = useRef(false);
  const { dna } = useBrandDna(workspaceId);
  // Home's "Coming up": the next dates that fit the brand (free, pure dates).
  const comingUp = useComingUp(workspaceId, 3);
  // Used by an APPROVED "save to memory" suggestion from a chat reply (the
  // path without chat tools). It lands in the brand's memory (ADR-0033).
  const saveMemoryNote = async (title: string, body: string) => {
    const { addMemory } = await import("@/lib/memory.functions");
    const text = !body.trim() ? title : !title.trim() ? body : `${title}: ${body}`;
    await addMemory({ data: { workspaceId, body: text.slice(0, 500), hours: null } });
    emitAppEvent("memory:changed", { workspaceId });
  };
  // What the reply being written is looking at right now ("Looking at your posts").
  const [activity, setActivity] = useState<ChatToolActivity | null>(null);
  const messagesRef = useRef<Msg[]>([]);

  /* ───────────── what a reply carries beside its words ───────────── */

  /** Change one reply's extras here and on its stored row (best effort). */
  const updateExtras = (
    messageId: string,
    change: (extras: ChatReplyExtras) => ChatReplyExtras,
  ) => {
    const current = messagesRef.current.find((m) => m.id === messageId);
    const next = change(current?.extras ?? {});
    setMessages((m) => m.map((x) => (x.id === messageId ? { ...x, extras: next } : x)));
    void supabase
      .from("chat_messages")
      .update({ metadata: next as never })
      .eq("workspace_id", workspaceId)
      .eq("id", messageId)
      .then(() => undefined);
  };

  const setAction = (messageId: string, action: ChatActionView) =>
    updateExtras(messageId, (extras) => ({
      ...extras,
      actions: (extras.actions ?? []).map((a) => (a.id === action.id ? action : a)),
    }));

  /** After a reload: ask the server where each button really stands. */
  const refreshActionStates = async (rows: Msg[]) => {
    const open = rows.flatMap((m) =>
      (m.extras?.actions ?? [])
        .filter((a) => a.state === "offered" || a.state === "running")
        .map((a) => a.id),
    );
    if (!open.length) return;
    try {
      const { getChatActions } = await import("@/lib/chat-actions.functions");
      const fresh = await getChatActions({ data: { workspaceId, ids: open.slice(0, 50) } });
      const byId = new Map(fresh.map((a) => [a.id, a]));
      setMessages((m) =>
        m.map((x) =>
          x.extras?.actions?.some((a) => byId.has(a.id))
            ? {
                ...x,
                extras: {
                  ...x.extras,
                  actions: x.extras.actions.map((a) => byId.get(a.id) ?? a),
                },
              }
            : x,
        ),
      );
    } catch {
      /* the stored state stays; a click still answers correctly */
    }
  };

  const replyHandlers = (messageId: string) => ({
    manageMemory: () => emitAppEvent("open:settings", { section: "memory" }),
    undoMemory: async (change: MemoryChange) => {
      try {
        const { removeMemory, restoreMemory } = await import("@/lib/memory.functions");
        const data = { workspaceId, id: change.id };
        if (change.op === "removed") await restoreMemory({ data });
        else await removeMemory({ data });
        emitAppEvent("memory:changed", { workspaceId });
        return true;
      } catch (error) {
        toast.error((error as Error)?.message || "Couldn't undo that. Try again.");
        return false;
      }
    },
    // A person clicked a button Mellox prepared. It runs once, as them.
    runAction: (action: ChatActionView) => {
      setAction(messageId, { ...action, state: "running", note: undefined });
      void (async () => {
        try {
          const { runChatAction } = await import("@/lib/chat-actions.functions");
          const result = await runChatAction({ data: { workspaceId, actionId: action.id } });
          setAction(messageId, result);
          if (result.state === "done") {
            emitAppEvent("content:changed");
            emitAppEvent("billing:changed");
          }
        } catch (error) {
          setAction(messageId, {
            ...action,
            state: "failed",
            note: (error as Error)?.message || "That didn't work. Ask again to retry.",
          });
        }
      })();
    },
    openPlace: (offer: { place: string }) => {
      const place = findPlace(offer.place);
      if (place) emitAppEvent(place.event, place.detail as never);
    },
  });
  // No background memory reader: chat's own remember / update_memory /
  // forget tools save in the reply (ADR-0033), and Brand DNA's "Sync from
  // chat" reads a conversation on a person's click. The reader used to run a
  // model call every few turns of every chat.

  const { reducedMotion } = useChatPrefs();

  useEffect(() => {
    conversationRef.current = conversationId;
    // The route catching up with the chat just started here: keep everything.
    if (preserveMessagesOnRouteRef.current) {
      preserveMessagesOnRouteRef.current = false;
      return;
    }
    // Another chat: nothing from the last one follows it.
    setMessages([]);
    setInput("");
    setClarifying(false);
    setFailedTurn(null);
    setHistoryLoading(false);
    setHistoryError(false);
    setShowJumpToLatest(false);
    nearBottomRef.current = true;
  }, [conversationId]);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null);
      const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
      const name = [meta.full_name, meta.name, meta.first_name].find(
        (v): v is string => typeof v === "string" && v.trim().length > 0,
      );
      setUserName(name ?? null);
    });
  }, []);

  const titleFromPrompt = (prompt: string) => {
    const clean = prompt
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[.!?]+$/, "");
    if (!clean) return "New chat";
    const words = clean.split(" ").slice(0, 8);
    const title = words.join(" ");
    return title.length > 58 ? `${title.slice(0, 55).trimEnd()}...` : title;
  };

  const ensureConversation = async (firstPrompt?: string) => {
    if (conversationRef.current) return conversationRef.current;
    const { data, error } = await supabase
      .from("conversations")
      .insert({
        workspace_id: workspaceId,
        title: firstPrompt ? titleFromPrompt(firstPrompt) : "New chat",
      })
      .select("id")
      .single();
    if (error || !data?.id) {
      console.error("conversation creation failed", {
        code: error?.code,
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
      });
      if (error?.code === "PGRST205" || error?.code === "42P01") {
        throw new Error("Chat storage is not initialized. Apply the latest Supabase migration.");
      }
      throw new Error(error?.message || "Could not start a conversation");
    }
    conversationRef.current = data.id;
    preserveMessagesOnRouteRef.current = true;
    skipNextHistoryLoadRef.current = true;
    emitAppEvent("chat:conversation-changed");
    return data.id;
  };

  useEffect(() => {
    let cancelled = false;
    if (conversationId) {
      if (skipNextHistoryLoadRef.current) {
        skipNextHistoryLoadRef.current = false;
      } else {
        setHistoryLoading(true);
        setHistoryError(false);
        void (async () => {
          // A conversation only opens inside its own workspace. A link to another
          // workspace's (or a deleted) conversation must not be reused — new
          // messages would otherwise attach to it under this workspace.
          const { data: owned, error: ownedError } = await supabase
            .from("conversations")
            .select("id")
            .eq("id", conversationId)
            .eq("workspace_id", workspaceId)
            .maybeSingle();
          if (cancelled) return;
          // A failed read is not "this chat isn't here": offer another try.
          if (ownedError) {
            setHistoryLoading(false);
            setHistoryError(true);
            return;
          }
          if (!owned) {
            setHistoryLoading(false);
            if (conversationRef.current === conversationId) conversationRef.current = null;
            toast.error("That conversation isn't in this workspace");
            navigate({ to: workspacePath(workspaceId), replace: true });
            return;
          }
          // The newest 100, shown oldest first.
          const { data, error } = await supabase
            .from("chat_messages")
            .select("*")
            .eq("workspace_id", workspaceId)
            .eq("conversation_id", conversationId)
            .order("created_at", { ascending: false })
            .limit(100);
          if (cancelled || conversationRef.current !== conversationId) return;
          setHistoryLoading(false);
          if (error) setHistoryError(true);
          if (data) {
            const rows = [...data]
              .reverse()
              .map(fromRow)
              .filter((m): m is Msg => m !== null);
            setMessages((current) => (current.length === 0 ? rows : current));
            requestAnimationFrame(() => scrollToLatest("auto"));
            void refreshActionStates(rows);
          }
        })();
      }
    }
    supabase
      .from("workspaces")
      .select("website_url")
      .eq("id", workspaceId)
      .maybeSingle()
      .then(({ data }) => {
        setSiteUrl(data?.website_url ?? null);
      });
    // Pull workspace activity so the chat can answer "what's pending / what did we publish" with real data.
    supabase
      .from("content_items")
      .select("title,status,channel,scheduled_at,created_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (!data) return;
        const pending = data.filter(
          (r: any) => r.status === "pending" || r.status === "needs_approval",
        ).length;
        const scheduled = data.filter((r: any) => r.status === "scheduled").length;
        const published = data.filter((r: any) => r.status === "published").length;
        const recentTitles = data
          .slice(0, 6)
          .map((r: any) => `${r.channel ?? "post"}: ${r.title ?? "(untitled)"} [${r.status}]`);
        setWsStats({ pending, scheduled, published, recentTitles });
      });
    // Coach briefing (cached in localStorage by TodayBrief).
    try {
      const raw = localStorage.getItem(`coach:briefing:v1:${workspaceId}`);
      if (raw) {
        const b = JSON.parse(raw);
        const bits: string[] = [];
        if (b?.focus?.title) bits.push(`Focus: ${b.focus.title}`);
        if (Array.isArray(b?.todaysMoves))
          bits.push(
            `Today: ${b.todaysMoves
              .slice(0, 3)
              .map((m: any) => m.title || m)
              .join(" · ")}`,
          );
        if (Array.isArray(b?.marketSignals))
          bits.push(
            `Market: ${b.marketSignals
              .slice(0, 2)
              .map((m: any) => m.title || m.signal || m)
              .join(" · ")}`,
          );
        if (bits.length) setCoachSummary(bits.join("\n"));
      }
    } catch {
      /* noop */
    }
    // Competitor alerts — recent unread.
    supabase
      .from("competitor_alerts")
      .select("kind,title,detail,detected_at,read_at")
      .eq("workspace_id", workspaceId)
      .order("detected_at", { ascending: false })
      .limit(6)
      .then(({ data }) => {
        if (!data?.length) return;
        const lines = data.map((a: any) => `- [${a.kind}] ${a.title}: ${a.detail ?? ""}`);
        setCompetitorSummary(lines.join("\n"));
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId, conversationId, historyAttempt]);

  /* ───────────── scrolling: stay with the reply while it's written ───────────── */

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const onChatScroll = () => {
    const c = scrollRef.current;
    if (!c) return;
    const gap = c.scrollHeight - c.scrollTop - c.clientHeight;
    const near = gap < 140;
    // Scrolling up, even a little, lets go of the reply being written.
    const movedUp = c.scrollTop < lastScrollTopRef.current - 2;
    lastScrollTopRef.current = c.scrollTop;
    nearBottomRef.current = movedUp ? gap < 8 : near;
    setShowJumpToLatest(!near && messagesRef.current.length > 0);
  };

  const showingConversation = messages.length > 0 || historyLoading;
  // Text reveals smoothly after state updates, so follow the content's size,
  // not just the message list.
  useEffect(() => {
    const el = contentRef.current;
    const c = scrollRef.current;
    if (!el || !c || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (nearBottomRef.current) c.scrollTop = c.scrollHeight;
    });
    ro.observe(el);
    // The box growing or a phone keyboard opening shrinks the list too.
    ro.observe(c);
    return () => ro.disconnect();
  }, [showingConversation]);

  // Hero-suggested prompts prefill the composer; ⌘K dispatches chat:focus.
  useEffect(() => {
    const onPrefill = (e: Event) => {
      const detail = (e as CustomEvent<unknown>).detail;
      let text: string | null = null;
      let focus = true;
      if (typeof detail === "string") text = detail;
      else if (detail && typeof detail === "object") {
        const d = detail as { text?: unknown; focus?: unknown };
        if (typeof d.text === "string") text = d.text;
        if (typeof d.focus === "boolean") focus = d.focus;
      }
      if (text !== null) {
        setInput(text);
        if (focus) composerRef.current?.focus();
      }
    };
    const onFocus = () => composerRef.current?.focus();
    // A prompt handed over from Command Center for THIS workspace only.
    try {
      const key = `chat:prefill:${workspaceId}`;
      const handed = sessionStorage.getItem(key);
      if (handed) {
        sessionStorage.removeItem(key);
        setInput(handed);
      }
    } catch {
      /* storage unavailable */
    }
    addAppEventListener("chat:prefill", onPrefill);
    addAppEventListener("chat:focus", onFocus);
    return () => {
      removeAppEventListener("chat:prefill", onPrefill);
      removeAppEventListener("chat:focus", onFocus);
    };
  }, [workspaceId]);

  // Put the caret in the box on a computer only: on a phone it would pop the
  // keyboard up by itself, and on Home it would open the slim pill unasked.
  const wasStreamingRef = useRef(false);
  useEffect(() => {
    if ((chatView || conversationId) && window.matchMedia("(pointer: fine)").matches)
      composerRef.current?.focus();
  }, []);
  useEffect(() => {
    if (!streaming && wasStreamingRef.current && window.matchMedia("(pointer: fine)").matches)
      composerRef.current?.focus();
    wasStreamingRef.current = streaming;
  }, [streaming]);

  // Compact brand context for the planner.
  const brandContext = (() => {
    const bits: string[] = [];
    if (dna.brandName) bits.push(`brand=${dna.brandName}`);
    if (dna.oneLiner) bits.push(`oneLiner=${dna.oneLiner}`);
    if (dna.voice) bits.push(`voice=${dna.voice}`);
    if (dna.audience) bits.push(`audience=${dna.audience}`);
    if (siteUrl) bits.push(`site=${siteUrl}`);
    return bits.join(" | ");
  })();

  // Analytics snapshot (source-labelled: GA4, Search Console, AI Visibility,
  // Mellox). Refreshed when analytics data changes; only sent when relevant.
  const fetchAnalyticsContext = useServerFn(getAnalyticsChatContext);
  const { data: analyticsContext } = useQuery({
    queryKey: ["analytics", workspaceId, "chat-context"],
    enabled: !!workspaceId,
    queryFn: () => fetchAnalyticsContext({ data: { workspaceId } }),
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const analyticsText = analyticsContext?.text ?? "";

  // Structured context sources — selection happens per-turn based on the
  // last user message so we never send irrelevant blocks.
  const ctxSources = useMemo(() => {
    const sections: import("@/lib/ai/context-select").CtxSection[] = [];
    const push = (
      id: string,
      label: string,
      body: string,
      keywords: string[],
      opts: { baseScore?: number; maxChars?: number } = {},
    ) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      sections.push({ id, label, body: trimmed, keywords, ...opts });
    };

    // Brand extended (only when the user asks about brand/positioning/etc.)
    const brandExtended: string[] = [];
    if (dna.about) brandExtended.push(`- About: ${dna.about}`);
    if (dna.industry) brandExtended.push(`- Industry: ${dna.industry}`);
    if (dna.businessModel) brandExtended.push(`- Business model: ${dna.businessModel}`);
    if (dna.uniqueValueProp) brandExtended.push(`- USP: ${dna.uniqueValueProp}`);
    if (dna.positioning) brandExtended.push(`- Positioning: ${dna.positioning}`);
    if (dna.mission) brandExtended.push(`- Mission: ${dna.mission}`);
    if (dna.values) brandExtended.push(`- Values: ${dna.values}`);
    push("brand-extended", "Brand context", brandExtended.join("\n"), [
      "brand",
      "positioning",
      "mission",
      "values",
      "story",
      "usp",
      "identity",
      "industry",
      "about",
    ]);

    // Products
    if (dna.products)
      push("products", "Products", dna.products, [
        "product",
        "products",
        "feature",
        "features",
        "offering",
        "service",
        "services",
        "pricing",
        "sku",
      ]);

    // Do / Don't rules — activate whenever the ask is about writing/tone
    const rules: string[] = [];
    if (dna.doRules) rules.push(`Do: ${dna.doRules}`);
    if (dna.dontRules) rules.push(`Don't: ${dna.dontRules}`);
    push(
      "rules",
      "Voice rules",
      rules.join("\n"),
      [
        "write",
        "post",
        "copy",
        "draft",
        "tone",
        "voice",
        "email",
        "caption",
        "headline",
        "hook",
        "cta",
      ],
      { baseScore: 1 },
    );

    // Visual identity
    const visual: string[] = [];
    if (dna.colors?.length)
      visual.push(
        `Colors: ${dna.colors
          .slice(0, 4)
          .map((c) => `${c.name} ${c.hex}`)
          .join(", ")}`,
      );
    if (dna.fonts?.length) visual.push(`Fonts: ${dna.fonts.slice(0, 3).join(", ")}`);
    push("visual", "Visual identity", visual.join("\n"), [
      "image",
      "logo",
      "color",
      "colors",
      "font",
      "fonts",
      "design",
      "visual",
      "brand kit",
      "palette",
      "typography",
    ]);

    // What the team told Mellox to remember is added on the server from the
    // brand's memory (ADR-0033), not from this browser.

    // Competitors
    if (dna.competitors?.length) {
      const body = dna.competitors
        .slice(0, 6)
        .map((c) => `- ${c.name}${c.positioning ? ` — ${c.positioning}` : ""}`)
        .join("\n");
      push("competitors", "Competitors", body, [
        "competitor",
        "competitors",
        "rival",
        "market",
        "landscape",
        "versus",
        "vs",
        "compare",
      ]);
    }

    // Customer signals
    const cs = dna.customer;
    if (cs && (cs.triggerSignals?.length || cs.objectionSignals?.length || cs.personas?.length)) {
      const parts: string[] = [];
      if (cs.personas?.length)
        parts.push(
          `Personas: ${cs.personas
            .slice(0, 4)
            .map((p) => p.name)
            .join(", ")}`,
        );
      if (cs.triggerSignals?.length)
        parts.push(
          `Triggers: ${cs.triggerSignals
            .slice(0, 4)
            .map((s) => s.text)
            .join(" | ")}`,
        );
      if (cs.objectionSignals?.length)
        parts.push(
          `Objections: ${cs.objectionSignals
            .slice(0, 4)
            .map((s) => s.text)
            .join(" | ")}`,
        );
      push("customer", "Customer signals", parts.join("\n"), [
        "customer",
        "persona",
        "audience",
        "buyer",
        "objection",
        "trigger",
        "pain",
        "icp",
        "segment",
      ]);
    }

    // Workspace activity
    if (
      wsStats &&
      (wsStats.pending || wsStats.scheduled || wsStats.published || wsStats.recentTitles.length)
    ) {
      const parts: string[] = [];
      if (wsStats.pending) parts.push(`Pending approvals: ${wsStats.pending}`);
      if (wsStats.scheduled) parts.push(`Scheduled: ${wsStats.scheduled}`);
      if (wsStats.published) parts.push(`Published recently: ${wsStats.published}`);
      if (wsStats.recentTitles.length)
        parts.push(`Recent: ${wsStats.recentTitles.slice(0, 4).join(" • ")}`);
      push("workspace", "Workspace activity", parts.join("\n"), [
        "approve",
        "approval",
        "schedule",
        "scheduled",
        "publish",
        "published",
        "calendar",
        "pending",
        "status",
        "queue",
        "recent",
      ]);
    }

    // Analytics (every line names its data source)
    if (analyticsText)
      push(
        "analytics",
        "Analytics",
        analyticsText,
        [
          "analytics",
          "traffic",
          "visits",
          "visitors",
          "sessions",
          "users",
          "clicks",
          "impressions",
          "ctr",
          "ranking",
          "position",
          "seo",
          "google",
          "search",
          "conversions",
          "performance",
          "results",
          "visibility",
          "drop",
          "growth",
          "why",
        ],
        { maxChars: 1200 },
      );

    // Coach briefing
    if (coachSummary)
      push(
        "coach",
        "Coach briefing",
        coachSummary,
        ["coach", "strategy", "plan", "priority", "focus", "week", "goal", "brief"],
        { maxChars: 500 },
      );

    // Competitor alerts
    if (competitorSummary)
      push(
        "comp-alerts",
        "Competitor alerts",
        competitorSummary,
        ["alert", "alerts", "competitor", "change", "launched", "announced", "update"],
        { maxChars: 400 },
      );

    return {
      brandName: dna.brandName,
      oneLiner: dna.oneLiner,
      voice: dna.voice,
      audience: dna.audience,
      website: siteUrl || dna.websiteUrl || undefined,
      sections,
    } satisfies import("@/lib/ai/context-select").CtxSources;
  }, [dna, siteUrl, wsStats, coachSummary, competitorSummary, analyticsText]);

  // Flat context kept for downstream callers that expected a single string
  // (planner, agent-tasks, etc.). Uses a generic query so all sections score.
  const chatContext = useMemo(() => {
    return buildSmartChatContext("", ctxSources, 3000);
  }, [ctxSources]);

  /* ───────────── Studio: start work from the chat ───────────── */

  const lastFinishedPiece = (history: Msg[]) => {
    const { sessions, jobs } = getStudioState();
    for (const m of [...history].reverse()) {
      if (m.kind !== "studio" || !m.payload) continue;
      const task = m.payload as StudioTaskPayload;
      const session = task.sessionId ? sessions.find((x) => x.id === task.sessionId) : null;
      const job =
        session?.lastGood ??
        (task.jobId ? jobs.find((j) => j.id === task.jobId) : null) ??
        session?.job;
      const found = job ? repurposeSourceFromJob(job) : null;
      if (found) return found;
    }
    return null;
  };

  const persistStudioCard = async (msg: Msg, conversation: string) => {
    const task = msg.payload as StudioTaskPayload;
    const jobId = task.sessionId ? await waitForJobId(task.sessionId) : null;
    await supabase.from("chat_messages").insert({
      id: msg.id,
      workspace_id: task.workspaceId,
      conversation_id: conversation,
      user_id: userId,
      role: "assistant",
      kind: "progress",
      content: `Studio: ${STUDIO_FORMATS[task.type]?.label ?? task.type}`,
      payload: { studio: { ...task, jobId } },
      status: "completed",
    });
    if (jobId) {
      setMessages((m) =>
        m.map((x) => (x.id === msg.id ? { ...x, payload: { ...x.payload, jobId } } : x)),
      );
    }
  };

  const addStudioCard = (task: Omit<StudioTaskPayload, "jobId">, conversation: string | null) => {
    const card: Msg = {
      id: crypto.randomUUID(),
      role: "assistant",
      kind: "studio",
      content: "",
      payload: { ...task, jobId: null },
      live: true,
    };
    setMessages((m) => [...m, card]);
    if (conversation) void persistStudioCard(card, conversation);
    // The Studio side panel is part of the page on larger screens; on phones
    // it would cover the chat, so it stays closed and the card shows progress.
    if (isDesktop()) emitAppEvent("open:studio");
  };

  const retryFailedTurn = async () => {
    const history = failedTurn;
    if (!history || streaming) return;
    setFailedTurn(null);
    setMessages((m) => m.filter((x) => x.kind !== "error" && x.kind !== "upgrade"));
    await runChatStream(history);
  };

  const pickStarter = (s: Starter) => {
    if (s.prompt) return void send(s.prompt);
    if (s.prefill) {
      setInput(s.prefill);
      requestAnimationFrame(() => composerRef.current?.focus());
    }
  };

  const send = async (override?: string) => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    try {
      await sendMessage(override);
    } finally {
      sendingRef.current = false;
      setPreparing(false);
    }
  };

  const sendMessage = async (override?: string) => {
    const text = (override ?? input).trim();
    const outgoingAttachments = attachments;
    const hasAttachments = outgoingAttachments.length > 0;
    if ((!text && !hasAttachments) || streaming || clarifying) return;
    if (attachments.some((a) => a.status === "reading")) {
      toast.message("Still reading your files…");
      return;
    }

    // Compose the outgoing user content: attachment context first, then user text.
    const ctx = attachmentsToContext(outgoingAttachments);
    const visibleText =
      text ||
      (hasAttachments
        ? `Please analyze the attached ${attachments.length === 1 ? "file" : "files"}.`
        : "");
    const attachSummary = hasAttachments
      ? `📎 ${outgoingAttachments.length} file${outgoingAttachments.length > 1 ? "s" : ""}: ${outgoingAttachments.map((a) => a.name).join(", ")}`
      : "";
    const displayContent = [attachSummary, visibleText].filter(Boolean).join("\n\n");
    const wireContent = [ctx, visibleText].filter(Boolean).join("\n\n");

    let activeConversationId: string;
    try {
      activeConversationId = await ensureConversation(text || visibleText);
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.includes("not initialized")
          ? "Chat storage is not initialized"
          : "Could not start this conversation",
        {
          description:
            error instanceof Error && error.message.includes("not initialized")
              ? "Apply the latest Supabase migration, then refresh Mellox."
              : error instanceof Error
                ? error.message
                : "Please refresh and try again.",
        },
      );
      return;
    }

    const userMsg: Msg = {
      id: crypto.randomUUID(),
      role: "user",
      kind: "text",
      content: displayContent,
      live: true,
    };
    const priorMessages = messagesRef.current;
    setMessages((m) => [...m, userMsg]);
    // A suggestion or shortcut leaves whatever the person was typing alone.
    if (override === undefined) setInput("");
    setAttachments([]);
    requestAnimationFrame(() => scrollToLatest());

    await supabase.from("chat_messages").insert({
      id: userMsg.id,
      workspace_id: workspaceId,
      conversation_id: activeConversationId,
      user_id: userId,
      role: "user",
      kind: "text",
      content: displayContent,
      status: "completed",
    });
    if (priorMessages.length === 0) {
      void supabase
        .from("conversations")
        .update({ title: titleFromPrompt(text || visibleText) })
        .eq("id", activeConversationId);
    }
    emitAppEvent("chat:conversation-changed");

    // Stash the wire content on the msg for history construction below.
    (userMsg as any)._wire = wireContent;

    // "Make me a …": start it in Studio now. No composer pop-up, no model round trip.
    const imageAttachments = outgoingAttachments.filter(
      (attachment) => attachment.kind === "image" && attachment.status === "ready",
    );
    const clipAttachments = outgoingAttachments.filter(
      (attachment) => attachment.kind === "video" && attachment.status === "ready",
    );
    const detectedIntent = clipAttachments.length
      ? detectAttachedClipIntent(text)
      : imageAttachments.length
        ? detectAttachedImageIntent(text)
        : detectCreateIntent(text);
    // "Turn this into a carousel" after chat made a piece: start from that piece.
    const repurpose = hasAttachments ? null : detectRepurposeIntent(text);
    const source = repurpose ? lastFinishedPiece(priorMessages) : null;
    const intent =
      repurpose && source
        ? repurpose
        : detectedIntent && (!hasAttachments || imageAttachments.length || clipAttachments.length)
          ? detectedIntent
          : null;
    if (intent) {
      const format = STUDIO_FORMATS[intent.type];
      // Clips are branded as filmed; several photos asked for as a video become a recap.
      const videoMode = clipAttachments.length
        ? ("brand" as const)
        : intent.type === "video" && imageAttachments.length >= 2
          ? ("recap" as const)
          : undefined;
      const choice =
        imageAttachments.length && !videoMode
          ? attachedPhotoChoice(text, imageAttachments.length)
          : undefined;
      const referenceMode = choice?.mode;
      let referenceAssetIds: string[] | undefined;
      let sourceVideoAssetIds: string[] | undefined;
      if (clipAttachments.length || imageAttachments.length) setPreparing(true);
      try {
        if (videoMode === "brand")
          sourceVideoAssetIds = await uploadStudioImages(clipAttachments, 5);
        else if (imageAttachments.length)
          referenceAssetIds = await uploadStudioImages(
            imageAttachments,
            videoMode === "recap" || referenceMode === "design"
              ? 6
              : referenceMode === "preserve"
                ? 1
                : 4,
          );
      } catch (error) {
        toast.error(`Couldn't use your attached ${videoMode === "brand" ? "clip" : "image"}`, {
          description: error instanceof Error ? error.message : "Please attach it again.",
        });
      }
      setPreparing(false);
      if (
        (videoMode === "brand" && !sourceVideoAssetIds?.length) ||
        (videoMode !== "brand" && imageAttachments.length && !referenceAssetIds?.length)
      ) {
        const history = [...priorMessages, userMsg]
          .filter((m) => m.kind === "text")
          .slice(-12)
          .map((m) => ({ role: m.role, content: (m as any)._wire || m.content }));
        await runChatStream(history, detectChatActions(text));
        return;
      }
      const sessionId = startInBackground({
        workspaceId,
        type: intent.type,
        brief: intent.brief,
        referenceAssetIds,
        referenceMode,
        extraControls: {
          ...(choice?.fidelity ? { photoFidelity: choice.fidelity } : {}),
          ...(videoMode ? { videoMode } : {}),
          ...(sourceVideoAssetIds ? { sourceVideoAssetIds } : {}),
        },
        origin: "chat",
        ...(repurpose && source
          ? {
              sourceContentId: source.contentItemId,
              sourceLabel: sourceLabelFor(source.from, source.title),
              platforms: source.platforms,
            }
          : {}),
      });
      if (sessionId) {
        const ack: Msg = {
          id: crypto.randomUUID(),
          role: "assistant",
          kind: "text",
          content:
            repurpose && source
              ? `On it — I'm making your ${format.noun} from your ${STUDIO_FORMATS[source.from].noun}, with the same facts. You can keep chatting while it works.`
              : videoMode === "brand"
                ? "On it — I'm adding your design and logo to your clips. The footage stays exactly as you filmed it."
                : videoMode === "recap"
                  ? "On it — I'm turning your photos into a short recap video, with your photos kept exact."
                  : imageAttachments.length
                    ? referenceMode === "preserve"
                      ? `On it — I'm making your ${format.noun} with your original photo kept intact.`
                      : referenceMode === "design"
                        ? choice?.fidelity === "blend"
                          ? `On it — I'm designing your ${format.noun} and blending your photos into it. Faces may change slightly.`
                          : `On it — I'm designing your ${format.noun} around your photos. Your photos stay exactly as they are.`
                        : referenceMode === "edit"
                          ? `On it — I'm editing your photo for the ${format.noun}. Everything outside the requested changes should stay intact.`
                          : `On it — I'm making a new ${format.noun} inspired by your attached image.`
                    : `On it — I'm making your ${format.noun} in Studio. ${format.estimate}, and you can keep chatting while it works.`,
          live: true,
        };
        setMessages((m) => [...m, ack]);
        void supabase.from("chat_messages").insert({
          id: ack.id,
          workspace_id: workspaceId,
          conversation_id: activeConversationId,
          user_id: userId,
          role: "assistant",
          kind: "text",
          content: ack.content,
          status: "completed",
        });
        addStudioCard(
          { sessionId, type: intent.type, brief: intent.brief, workspaceId },
          activeConversationId,
        );
        return;
      }
    }

    // Ask clarifying questions only when a conversation starts with a bare
    // request to make something (shouldAskClarify, pure); everything else is
    // answered straight away, with no extra model call.
    let payload: ClarifyPayload | null = null;
    if (priorMessages.filter((m) => m.role === "user").length === 0 && shouldAskClarify(text)) {
      setClarifying(true);
      try {
        const cr = await authedFetch("/api/clarify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: text, brandContext }),
        });
        if (cr.ok) {
          const j = await cr.json();
          if (j?.needs_clarification && Array.isArray(j.questions) && j.questions.length) {
            payload = { rationale: j.rationale, questions: j.questions };
          }
        }
      } catch {
        /* answer without clarifying */
      }
    }

    if (payload) {
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          kind: "clarify",
          content: "",
          payload: { ...payload, done: false },
          live: true,
        },
      ]);
      // Wait for the user to submit/skip via ClarifyCard handlers.
      return;
    }

    setClarifying(false);
    const history = [...priorMessages, userMsg]
      .filter((m) => m.kind === "text")
      .slice(-12)
      .map((m) => ({ role: m.role, content: (m as any)._wire || m.content }));
    await runChatStream(history, detectChatActions(text));
  };

  /** Answer the last question again, replacing the reply shown after it. */
  const regenerateLatest = async () => {
    if (streaming || clarifying) return;
    const current = messagesRef.current;
    const lastUserIdx = current
      .map((m) => m.role === "user" && m.kind === "text")
      .lastIndexOf(true);
    if (lastUserIdx === -1) return;
    const kept = current.slice(0, lastUserIdx + 1);
    setMessages(kept);
    const history = kept
      .filter((m) => m.kind === "text")
      .slice(-12)
      .map((m) => ({ role: m.role, content: (m as any)._wire || m.content }));
    await runChatStream(history);
  };

  const runChatStream = async (
    history: { role: string; content: string }[],
    detectedActions: ChatAction[] = [],
  ) => {
    // Captured when the request starts: the reply is saved to THIS workspace
    // and conversation even if the user opens another chat before it finishes.
    const streamWorkspaceId = workspaceId;
    const streamConversationId = conversationRef.current;
    streamConversationRef.current = streamConversationId;
    // New rows go on screen only while that chat is still the one shown.
    const here = () => conversationRef.current === streamConversationId;
    const append = (msg: Msg) => {
      if (here()) setMessages((m) => [...m, msg]);
    };
    const aId = crypto.randomUUID();
    let acc = "";
    const controller = new AbortController();
    abortRef.current = controller;
    setFailedTurn(null);
    setStreaming(true);
    nearBottomRef.current = true;
    emitAppEvent("chat:working", { label: "Mellox is thinking…" });
    const lastUser = [...history].reverse().find((h) => h.role === "user")?.content ?? "";
    if (lastUser) {
      const plan = planFromPrompt(lastUser, { siteUrl, brand: dna.brandName });
      startPreviewPlan(plan);
    }
    try {
      const smartCtx = buildSmartChatContext(lastUser, ctxSources, 2500);
      // The server summarises older turns (history-summary.server.ts); the
      // client only sends the recent window, within the route's 40-turn cap.
      const recentMessages = history.slice(-40);

      const res = await authedFetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          messages: recentMessages,
          context: smartCtx,
          modelId,
          workspaceId: streamWorkspaceId,
          conversationId: streamConversationId,
        }),
        signal: controller.signal,
        workspaceId: streamWorkspaceId,
        // An empty balance or locked model shows an upgrade card in the chat.
        billingInline: true,
      });

      const billingNotice = res.headers.get("X-Mellox-Notice");
      if (billingNotice) toast.message(billingNotice);

      if (res.status === 402) {
        const block = await res.json().catch(() => null);
        if (here()) setFailedTurn(history);
        append({
          id: crypto.randomUUID(),
          role: "assistant",
          kind: "upgrade",
          content: "",
          payload:
            block && typeof block.code === "string" ? block : { code: "insufficient_balance" },
          live: true,
        });
        stopPreviewPlan();
        return;
      }

      if (!res.ok || !res.body) {
        const errorPayload = await res.json().catch(() => null);
        const detail =
          typeof errorPayload?.error === "string" ? errorPayload.error : "Please try again.";
        const reason =
          res.status === 429
            ? "You're sending messages quickly. Wait a moment and try again."
            : res.status === 401
              ? "You've been signed out. Sign in again, then try once more."
              : res.status >= 500
                ? "Mox couldn't answer just now. Try again in a moment."
                : detail;
        if (here()) setFailedTurn(history);
        append({
          id: crypto.randomUUID(),
          role: "assistant",
          kind: "error",
          content: reason,
          live: true,
        });
        stopPreviewPlan();
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let truncated = false;
      // Memory changes and buttons the server sends alongside the words.
      const extras: ChatReplyExtras = {};
      append({
        id: aId,
        role: "assistant",
        kind: "text",
        content: "",
        status: "streaming",
        live: true,
      });
      while (true) {
        if (controller.signal.aborted) {
          await reader.cancel().catch(() => {});
          break;
        }
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") break;
          try {
            const parsed = JSON.parse(json);
            // Server markers: the reply hit the output ceiling (meterSseStream),
            // is reading the workspace, or changed memory / prepared buttons.
            const mark = parsed?.mellox as ChatStreamEvent | undefined;
            if (mark?.truncated) truncated = true;
            if (mark?.tool) setActivity(mark.tool.state === "start" ? mark.tool : null);
            if (mark?.memory || mark?.actions || mark?.offers) {
              Object.assign(extras, parseReplyExtras({ ...extras, ...mark }));
            }
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              acc += delta;
              // Hide an action tag while it is still being written.
              const visible = acc.replace(/\[\[action:[^\]]*(?:\]\]|$)/g, "");
              setMessages((m) => m.map((x) => (x.id === aId ? { ...x, content: visible } : x)));
            }
          } catch {
            // The line is complete, so a bad one is skipped: putting it back
            // would stall the rest of the reply behind it.
          }
        }
      }
      if (truncated) {
        acc += "\n\n_(This reply hit the length limit. Say “continue” to get the rest.)_";
      }
      // The message is charged when the reply finishes: refresh the balance.
      emitAppEvent("billing:changed");

      // Action tags become buttons and approval cards under the reply.
      // Nothing is opened or run here.
      let offers: ChatToolCall[] = [];
      let suggestions: ChatToolCall[] = [];
      try {
        const { parseToolCalls, requiresApproval } = await import("@/lib/chat-tools");
        const { calls, cleaned } = parseToolCalls(acc);
        acc = cleaned;
        suggestions = calls.filter((c) => requiresApproval(c.kind));
        offers = calls.filter((c) => !requiresApproval(c.kind));
      } catch (e) {
        console.warn("tool parse failed", e);
      }
      const carried = hasExtras(extras);
      // Nothing came back at all: say so, with a way to try again.
      if (!acc.trim() && !carried && !offers.length && !suggestions.length) {
        if (controller.signal.aborted) throw new DOMException("Stopped", "AbortError");
        throw new Error("Mox didn't send a reply.");
      }
      setMessages((m) =>
        m.map((x) =>
          x.id === aId
            ? { ...x, content: acc, status: "completed", ...(carried ? { extras } : {}) }
            : x,
        ),
      );
      if (extras.memory?.length) {
        emitAppEvent("memory:changed", { workspaceId: streamWorkspaceId });
      }
      // One set of buttons per reply: our own guesses step aside when the
      // reply already brought some.
      const detected =
        suggestions.length || extras.offers?.length || extras.actions?.length
          ? []
          : detectedActions;
      if (offers.length || suggestions.length || detected.length) {
        const payload: ActionsPayload = { offers, suggestions, actions: detected };
        append({
          id: crypto.randomUUID(),
          role: "assistant",
          kind: "actions",
          content: "",
          payload,
          live: true,
        });
      }

      if (streamConversationId && (acc.trim() || carried)) {
        await supabase.from("chat_messages").insert({
          id: aId,
          workspace_id: streamWorkspaceId,
          conversation_id: streamConversationId,
          user_id: userId,
          role: "assistant",
          kind: "text",
          content: acc,
          status: "completed",
          ...(carried ? { metadata: extras as never } : {}),
        });
        emitAppEvent("chat:conversation-changed");
      }
    } catch (error) {
      stopPreviewPlan();
      if ((error as Error)?.name === "AbortError" || controller.signal.aborted) {
        // The user stopped it. Keep whatever streamed in and say so, rather
        // than reporting a connection failure they caused deliberately.
        setMessages((m) =>
          m
            .filter((x) => !(x.status === "streaming" && !x.content))
            .map((x) => (x.status === "streaming" ? { ...x, status: "cancelled" as const } : x)),
        );
        append({
          id: crypto.randomUUID(),
          role: "assistant",
          kind: "notice",
          content: "Stopped.",
          live: true,
        });
        // What was written before Stop is still there after a reload.
        const partial = acc.replace(/\[\[action:[^\]]*(?:\]\]|$)/g, "").trim();
        if (partial && streamConversationId) {
          void supabase
            .from("chat_messages")
            .insert({
              id: aId,
              workspace_id: streamWorkspaceId,
              conversation_id: streamConversationId,
              user_id: userId,
              role: "assistant",
              kind: "text",
              content: partial,
              status: "completed",
            })
            .then(() => undefined);
        }
      } else {
        const raw = (error as Error)?.message?.trim() ?? "";
        const reason =
          !raw || /failed to fetch|networkerror|network error|load failed|terminated/i.test(raw)
            ? "The connection dropped. Check your internet and try again."
            : raw;
        if (here()) setFailedTurn(history);
        setMessages((m) => m.filter((x) => !(x.status === "streaming" && !x.content)));
        append({
          id: crypto.randomUUID(),
          role: "assistant",
          kind: "error",
          content: reason,
          live: true,
        });
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreaming(false);
      setActivity(null);
      setMessages((m) =>
        m.map((x) => (x.status === "streaming" ? { ...x, status: "completed" as const } : x)),
      );
      emitAppEvent("chat:idle");
      completePreviewPlan("All done", "Your update is ready");
    }
  };

  const continueAfterClarify = async (
    clarifyMsgId: string,
    answers: Record<string, string[]>,
    payload: ClarifyPayload,
  ) => {
    // Render the answers summary into the clarify card and lock it.
    setMessages((m) =>
      m.map((x) =>
        x.id === clarifyMsgId
          ? { ...x, payload: { ...x.payload, done: true, submitted: answers } }
          : x,
      ),
    );
    setClarifying(false);

    const summaryLines = payload.questions
      .map((q) => {
        const vals = answers[q.id] ?? [];
        if (!vals.length) return null;
        return `- ${q.label}: ${vals.join(", ")}`;
      })
      .filter(Boolean);
    const userClarification = `My choices:\n${summaryLines.join("\n")}`;

    const synthetic: Msg = {
      id: crypto.randomUUID(),
      role: "user",
      kind: "text",
      content: userClarification,
      live: true,
    };
    const prior = messagesRef.current;
    setMessages((m) => [...m, synthetic]);
    let activeConversationId: string;
    try {
      activeConversationId = await ensureConversation();
    } catch {
      toast.error("Couldn't send your choices. Try again.");
      return;
    }
    await supabase.from("chat_messages").insert({
      id: synthetic.id,
      workspace_id: workspaceId,
      conversation_id: activeConversationId,
      user_id: userId,
      role: "user",
      kind: "text",
      content: userClarification,
      status: "completed",
    });

    const history = [...prior, synthetic]
      .filter((m) => m.kind === "text")
      .slice(-14)
      .map((m) => ({ role: m.role, content: (m as any)._wire || m.content }));
    await runChatStream(history);
  };

  const skipClarify = (msgId: string) => {
    setMessages((arr) =>
      arr.map((x) =>
        x.id === msgId ? { ...x, payload: { ...x.payload, done: true, submitted: {} } } : x,
      ),
    );
    setClarifying(false);
    const history = messagesRef.current
      .filter((x) => x.kind === "text")
      .slice(-12)
      .map((x) => ({ role: x.role, content: (x as any)._wire || x.content }));
    void runChatStream(history);
  };

  const executeOffer = async (call: ChatToolCall): Promise<ChatToolResult> => {
    const { executeToolCall } = await import("@/lib/chat-tools");
    return executeToolCall(call, { workspaceId, saveMemory: saveMemoryNote });
  };

  /* ───────────── render ───────────── */

  const empty = messages.length === 0 && !historyLoading && !historyError;
  // Home (Mellox 2.0): a new chat outside the Chat entry shows the cards, with
  // the message box docked under them. Sending moves to the conversation.
  const home = empty && !conversationId && !chatView;
  // In the phone app Home and a new chat are the same calm screen.
  const phoneHome = Boolean(usePhoneStyle()) && empty;
  const inboxWaiting = useInboxWaiting(workspaceId);
  // Home and the phone app dock the message box at the bottom.
  const docked = home || phoneHome;
  const last = messages[messages.length - 1];
  const lastTextIdx = messages
    .map((m) => m.kind === "text" && m.role === "assistant")
    .lastIndexOf(true);
  const lastQuestion = messages.reduce(
    (q, m) => (m.kind === "text" && m.role === "user" ? m.content : q),
    "",
  );
  const waitingForWords =
    preparing || (clarifying && !messages.some((m) => m.kind === "clarify" && !m.payload?.done))
      ? true
      : streaming &&
        streamConversationRef.current === conversationRef.current &&
        (last?.role !== "assistant" || (last.kind === "text" && !last.content));
  const lastUserText = [...messages].reverse().find((m) => m.role === "user")?.content;
  // Follow-up ideas only under a reply that has no buttons of its own.
  const showNextSteps =
    !streaming &&
    !clarifying &&
    !preparing &&
    last?.role === "assistant" &&
    last.kind === "text" &&
    !!last.content &&
    !last.extras?.actions?.length &&
    !last.extras?.offers?.length;

  const placeholder = attachments.length
    ? "Ask something about your files…"
    : empty
      ? "Ask Mox anything…"
      : "Reply to Mox…";

  // Autopilot has its own area on Home; elsewhere the box's toolbar keeps a
  // small pill that opens it. The box itself never changes for Autopilot.
  const autopilot = useComposerAutopilot({ workspaceId, hidden: docked });
  // What waits for a person and what is running, read once for the box and
  // the ideas under it (src/lib/pulse/pulse.ts). Free; starts nothing.
  const pulse = useWorkspacePulse(workspaceId).data;
  // The "/" menu leaves out what this workspace doesn't have.
  const proofStatus = useServerFn(getProofEngineStatus);
  const proofEngine = useQuery({
    queryKey: ["proof-engine-status", workspaceId],
    queryFn: () => proofStatus({ data: { workspaceId } }),
    staleTime: 10 * 60_000,
    retry: false,
  }).data;
  const autopilotStatus = useAutopilotStatus(workspaceId).data;
  const memoryAvailable = useMemoryAvailable(workspaceId);
  const hiddenPlaces = [
    ...(proofEngine?.enabled ? [] : ["experiments"]),
    ...(autopilotStatus && !autopilotStatus.enabled ? ["autopilot"] : []),
    ...(memoryAvailable ? [] : ["memory"]),
  ];
  // Home's cards (free reads; a card only opens a place).
  const startHere = useStartHere(workspaceId);
  // Same cached read Start here already makes: what is new and what is missing.
  const brainOverview = useBrainOverview(workspaceId).data ?? null;
  const openCreate = useOpenCreate();
  // Home's idea deck (Holo's Idea swipe). Picking one opens the composer with
  // it; nothing is made yet.
  const [swipe, setSwipe] = useState(false);
  // Ideas are a model call: they load when a person opens the deck (the
  // last batch this browser kept shows at once), never on idle or hover.
  const openWaiting = () => {
    const place = pulse ? waitingPlace(pulse) : null;
    if (!place) return;
    navigate({
      to:
        place.to === "autopilot"
          ? autopilotPath(workspaceId)
          : campaignsPath(workspaceId, place.to === "campaign" ? { c: place.id } : {}),
    });
  };

  // Home as a command center: the last 28 days from stored rows, what to do
  // next, and ideas already in this browser (never a model call from here).
  const report = useHomeReport(workspaceId, docked);
  const results = useMemo(
    () => (report.data ? homeResults(report.data, pulse) : report.error ? undefined : null),
    [report.data, report.error, pulse],
  );
  const suggestions = useMemo(
    () => homeSuggestions({ brain: brainOverview, pulse, report: report.data, comingUp }),
    [brainOverview, pulse, report.data, comingUp],
  );
  const [madeIdeas, setMadeIdeas] = useState<StudioIdea[]>([]);
  // Read again when the deck closes (it may have brought new ones) or the brand changes.
  useEffect(() => {
    if (docked && !swipe) setMadeIdeas(cachedIdeas(workspaceId)?.ideas ?? []);
  }, [docked, swipe, workspaceId, dna]);
  // Free ideas (dates, products, what any business can show): the deck opens on
  // them at once, with no wait and no model call.
  const products = pulse?.products;
  const starters = useMemo(
    () => starterIdeas({ brandName: dna.brandName, products, comingUp }),
    [dna.brandName, products, comingUp],
  );
  const ideas = useMemo(() => {
    // Read again when the deck closes: what was skipped or saved is not shown twice.
    const left = (list: StudioIdea[]) =>
      newDeck(
        list,
        swipe ? [] : readSavedIdeas(workspaceId),
        swipe ? [] : readSkippedIdeas(workspaceId),
      ).queue;
    const list = homeIdeas(left(madeIdeas), left(starters));
    return {
      list: list.length ? list : homeIdeas([], starters),
      look: { brand: dna.brandName, logoUrl: dna.logoUrl, ...brandInks(dna.colors) },
    };
  }, [madeIdeas, starters, swipe, workspaceId, dna.brandName, dna.logoUrl, dna.colors]);

  // Posts to approve right on Home, the same list on the web and in the apps.
  const waitingPosts = useWaitingPosts(workspaceId, docked);
  const approvals = waitingPosts.list
    ? {
        list: waitingPosts.list,
        onApprove: waitingPosts.approve,
        onSkip: waitingPosts.skip,
        onOpen: (post: WaitingPost) => void openItemOrJob(post.contentItemId),
        onSeeAll: openWaiting,
      }
    : null;

  const layoutTransition = reducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 260, damping: 32, mass: 0.9 };

  return (
    <LayoutGroup id="mellox-chat">
      {docked && swipe ? (
        <IdeaSwipeDeck
          open
          onOpenChange={setSwipe}
          workspaceId={workspaceId}
          look={ideas.look}
          starters={starters}
          onPick={(idea) => openCreate.open(idea.type, { brief: idea.brief })}
        />
      ) : null}
      <div className="mx-chat relative flex h-full min-h-0 flex-col">
        {/* Conversation (or the greeting above the centered message box) */}
        <div
          ref={scrollRef}
          onScroll={onChatScroll}
          data-home-scroll={docked || undefined}
          className={cn(
            "mx-scroll min-h-0 overflow-y-auto overscroll-contain",
            docked
              ? "flex-1"
              : empty
                ? "flex flex-[1_1_0%] flex-col [justify-content:safe_flex-end] pb-7 [@media(max-height:500px)]:pb-2"
                : // Messages fade out just above the box, whatever the canvas.
                  "flex-1 [mask-image:linear-gradient(to_bottom,black_calc(100%-2.5rem),transparent)]",
          )}
        >
          {phoneHome ? (
            <PhoneHome
              name={userName}
              brand={dna.brandName}
              start={startHere}
              pulse={pulse}
              autopilot={autopilotStatus?.enabled ? autopilotStatus : null}
              create={openCreate}
              onOpenWaiting={openWaiting}
              onSwipe={() => setSwipe(true)}
              results={results}
              next={suggestions[0]}
              messages={inboxWaiting}
              approvals={approvals}
            />
          ) : home ? (
            // Coming back to Home fades the cards in (CSS only, never left half-drawn).
            <div className="ds-enter">
              <HomeBento
                start={startHere}
                next={suggestions}
                results={results}
                ideas={ideas}
                pulse={pulse}
                onOpenWaiting={openWaiting}
                onSwipe={() => setSwipe(true)}
                brain={brainOverview}
                autopilot={<HomeAutopilot workspaceId={workspaceId} campaigns={pulse?.campaigns} />}
                inbox={<HomeInbox workspaceId={workspaceId} />}
                approvals={approvals}
              />
            </div>
          ) : empty ? (
            <ChatGreeting name={userName} brand={dna.brandName} reducedMotion={reducedMotion} />
          ) : (
            <div
              ref={contentRef}
              className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-4 pb-12 pt-6 md:px-6 md:pt-10"
            >
              {historyLoading && messages.length === 0 ? <HistorySkeleton /> : null}
              {historyError && messages.length === 0 ? (
                <ErrorState
                  size="sm"
                  title="Couldn't open this chat"
                  detail="Check your internet and try again."
                  onRetry={() => setHistoryAttempt((n) => n + 1)}
                />
              ) : null}
              {messages.map((m, i) => {
                const animate = !!m.live && !reducedMotion;
                if (m.kind === "clarify" && m.payload) {
                  return (
                    <motion.div
                      key={m.id}
                      initial={animate ? { opacity: 0, y: 10 } : false}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <ClarifyCard
                        payload={m.payload}
                        done={!!m.payload.done}
                        submittedAnswers={m.payload.submitted}
                        onSubmit={(answers) => void continueAfterClarify(m.id, answers, m.payload)}
                        onSkip={() => skipClarify(m.id)}
                      />
                    </motion.div>
                  );
                }
                if (m.kind === "studio" && m.payload) {
                  return <StudioTaskCard key={m.id} task={m.payload as StudioTaskPayload} />;
                }
                if (m.kind === "actions") {
                  const p = (m.payload ?? {}) as ActionsPayload;
                  return (
                    <div key={m.id} className="-mt-3 flex flex-col gap-3">
                      <ChatOffers
                        offers={p.offers}
                        actions={p.actions}
                        execute={executeOffer}
                        onStudioStarted={(result, call) =>
                          addStudioCard(
                            {
                              sessionId: result.sessionId ?? null,
                              type:
                                getStudioState().sessions.find((s) => s.id === result.sessionId)
                                  ?.type ?? "social",
                              brief: call.params.brief || call.params.prompt || "",
                              workspaceId,
                            },
                            conversationRef.current,
                          )
                        }
                      />
                      {p.suggestions?.length ? (
                        <SuggestedActions suggestions={p.suggestions} execute={executeOffer} />
                      ) : null}
                    </div>
                  );
                }
                if (m.kind === "notice") return <NoticeMessage key={m.id} content={m.content} />;
                if (m.kind === "upgrade") {
                  return (
                    <UpgradePrompt
                      key={m.id}
                      block={m.payload}
                      onRetry={
                        i === messages.length - 1 && failedTurn
                          ? () => void retryFailedTurn()
                          : undefined
                      }
                    />
                  );
                }
                if (m.kind === "error") {
                  return (
                    <ErrorMessage
                      key={m.id}
                      content={m.content}
                      onRetry={
                        i === messages.length - 1 && failedTurn
                          ? () => void retryFailedTurn()
                          : undefined
                      }
                    />
                  );
                }
                if (m.role === "user") {
                  return (
                    <UserMessage
                      key={m.id}
                      content={m.content}
                      animate={animate}
                      onEdit={(t) => {
                        setInput(t);
                        requestAnimationFrame(() => composerRef.current?.focus());
                      }}
                    />
                  );
                }
                // An empty reply that hasn't started yet shows the thinking row instead.
                if (m.status === "streaming" && !m.content) return null;
                return (
                  <AssistantMessage
                    key={m.id}
                    content={m.content}
                    question={i === lastTextIdx ? lastQuestion : undefined}
                    streaming={m.status === "streaming"}
                    isLast={i === lastTextIdx}
                    reducedMotion={reducedMotion}
                    animate={animate}
                    onRetry={
                      i === lastTextIdx && !streaming ? () => void regenerateLatest() : undefined
                    }
                  >
                    {m.status === "streaming" && activity ? (
                      <ToolActivity activity={activity} />
                    ) : null}
                    {hasExtras(m.extras) ? (
                      <ReplyExtras extras={m.extras!} handlers={replyHandlers(m.id)} />
                    ) : null}
                  </AssistantMessage>
                );
              })}

              <AnimatePresence>
                {waitingForWords ? (
                  <ThinkingIndicator
                    brain={replyBrain(lastQuestion)}
                    key="thinking"
                    label={
                      preparing
                        ? "Adding your files"
                        : clarifying
                          ? "Reading your message"
                          : activity?.label
                    }
                  />
                ) : null}
              </AnimatePresence>

              {showNextSteps ? (
                <NextStepSuggestions
                  lastUserMessage={lastUserText}
                  onPick={(p) => void send(p)}
                  workspaceId={workspaceId}
                  brandContext={chatContext}
                />
              ) : null}
            </div>
          )}
        </div>

        {/* Message box — centered for a new chat, pinned to the bottom after */}
        <motion.div
          layout="position"
          transition={layoutTransition}
          className={cn(
            // No painted fade here: a flat canvas-grey band can't match the
            // tinted wash, and on the greeting it lay over the headline. The
            // conversation fades out by a mask on its own scroll area instead.
            "relative z-10 mx-auto w-full shrink-0 px-3 md:px-6",
            docked
              ? "max-w-[760px] pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-2"
              : "max-w-3xl",
          )}
        >
          <AnimatePresence>
            {showJumpToLatest && !empty ? (
              <motion.button
                key="jump"
                type="button"
                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.9 }}
                transition={{ duration: 0.18 }}
                onClick={() => scrollToLatest()}
                aria-label="Scroll to latest message"
                className="mx-jump"
              >
                <ArrowDown className="size-4" />
              </motion.button>
            ) : null}
          </AnimatePresence>
          {mobileAccessory ? <div className="mb-2">{mobileAccessory}</div> : null}

          <ChatComposer
            ref={composerRef}
            // Home docks a slim Holo pill; a new chat keeps the big box.
            hero={empty && !docked}
            slim={docked}
            value={input}
            onChange={setInput}
            onSend={() => void send()}
            onStop={stopStreaming}
            onAddFiles={(f) => void addFiles(f)}
            onRemoveAttachment={removeAttachment}
            attachments={attachments}
            streaming={streaming}
            busy={clarifying || preparing}
            hiddenPlaces={hiddenPlaces}
            modelId={modelId}
            onModelChange={changeModel}
            placeholder={placeholder}
            toolbarSlot={
              <>
                {autopilot.toolbarSlot}
                {/* Home's "Right now" already says what waits. */}
                {pulse && !home ? <WaitingChip pulse={pulse} onOpen={openWaiting} /> : null}
              </>
            }
            // The "/" menu: a person's own pick, so it may open a place or ask.
            onCommand={(command) => {
              if (command.run.type === "prefill") return setInput(command.run.text);
              setInput("");
              if (command.run.type === "send") return void send(command.run.text);
              const place = findPlace(command.run.place);
              if (place) emitAppEvent(place.event, place.detail as never);
            }}
          />
        </motion.div>

        {/* Starters under the centered box, or a quiet note under the bottom one.
            On Home the starters sit in the cards instead. */}
        <div
          hidden={docked}
          className={cn(
            "shrink-0 px-3 md:px-6",
            empty
              ? "flex min-h-0 flex-[1_1_0%] flex-col items-center overflow-y-auto overscroll-contain pb-4 pt-5"
              : "pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2",
          )}
        >
          {empty ? (
            <ChatStarters source={dna} pulse={pulse} onPick={pickStarter} />
          ) : (
            <p className="text-center text-[11.5px] text-muted-foreground/80">
              Mellox can make mistakes. Check important details.
            </p>
          )}
        </div>
      </div>
    </LayoutGroup>
  );
}

function HistorySkeleton() {
  return (
    <div className="flex flex-col gap-7" aria-hidden>
      <div className="ml-auto h-10 w-1/2 animate-pulse rounded-2xl bg-muted" />
      <div className="space-y-2.5">
        <div className="h-3 w-11/12 animate-pulse rounded-full bg-muted" />
        <div className="h-3 w-4/5 animate-pulse rounded-full bg-muted" />
        <div className="h-3 w-3/5 animate-pulse rounded-full bg-muted" />
      </div>
    </div>
  );
}
