"use client";

import { openFeatureUpgrade } from "@/components/app/FeatureGate";
import { PlanLock } from "@/components/app/billing/billing-ui";
import { useEntitlements } from "@/lib/billing/use-entitlements";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { matchCommands, type ChatCommand } from "@/lib/chat/commands";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUp,
  Check,
  ChevronDown,
  File as FileIcon,
  FileImage,
  FileSpreadsheet,
  FileText,
  Paperclip,
  Plus,
  X,
} from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { niceSize, type Attachment } from "@/lib/file-extract";
import { duration, ease } from "@/lib/motion";
import { usePhoneStyle } from "@/lib/mobile/native";
import { ComposerSheet } from "./ComposerSheet";

export const CHAT_MODELS: { id: string; label: string; shortLabel: string; hint: string }[] = [
  { id: "mellox-flash", label: "Mellox Flash", shortLabel: "Flash", hint: "Fast answers" },
  { id: "mellox-pro", label: "Mellox Pro", shortLabel: "Pro", hint: "Deeper thinking" },
];

export type ChatComposerHandle = { focus: () => void };

type Props = {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveAttachment: (id: string) => void;
  attachments: Attachment[];
  streaming: boolean;
  busy: boolean;
  modelId: string;
  onModelChange: (id: string) => void;
  placeholder: string;
  hero?: boolean;
  /** One line with the tools beside it; grows once a person writes (Home's dock). */
  slim?: boolean;
  /** Extra control next to "Add files" (the Autopilot switch). */
  toolbarSlot?: React.ReactNode;
  /** Shown in place of the text box and its toolbar (Autopilot, while it is on). */
  cover?: React.ReactNode;
  /** Lights the box while Autopilot runs. */
  autopilot?: "on" | "paused" | "setup" | "off" | null;
  /** A person picked something from the "/" menu. Without it the menu is off. */
  onCommand?: (command: ChatCommand) => void;
  /** Places the "/" menu leaves out (a flag that is off). */
  hiddenPlaces?: string[];
};

export const ChatComposer = forwardRef<ChatComposerHandle, Props>(function ChatComposer(
  {
    value,
    onChange,
    onSend,
    onStop,
    onAddFiles,
    onRemoveAttachment,
    attachments,
    streaming,
    busy,
    modelId,
    onModelChange,
    placeholder,
    hero,
    slim,
    toolbarSlot,
    cover,
    autopilot,
    onCommand,
    hiddenPlaces,
  },
  ref,
) {
  const covered = Boolean(cover);
  // The "/" menu: every place in Mellox and a few common asks.
  const hiddenKey = (hiddenPlaces ?? []).join(",");
  const commands = useMemo(
    () => (onCommand ? matchCommands(value, 8, hiddenKey.split(",")) : []),
    [onCommand, value, hiddenKey],
  );
  const [picked, setPicked] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    setPicked(0);
    setDismissed(false);
  }, [value]);
  const menuOpen = commands.length > 0 && !dismissed;
  // Arrow keys keep the chosen row in view.
  const pickedId = menuOpen ? commands[picked]?.id : undefined;
  useEffect(() => {
    if (pickedId)
      document.getElementById(`mx-command-${pickedId}`)?.scrollIntoView({ block: "nearest" });
  }, [pickedId]);
  const pick = (command: ChatCommand) => {
    onCommand?.(command);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // The phone app: one line, and everything else in the plus's sheet.
  const phone = usePhoneStyle();
  const photosRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const dragCounter = useRef(0);
  const shellRef = useRef<HTMLDivElement>(null);
  // Slim: one line with the tools beside it until a person starts writing.
  const [writing, setWriting] = useState(false);
  const isSlim = Boolean(slim) && !covered && !writing && !value && attachments.length === 0;

  useImperativeHandle(ref, () => ({ focus: () => textareaRef.current?.focus() }), []);

  // Grow with the text up to ~9 lines, then scroll.
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    const max = phone ? 132 : hero ? 260 : 220;
    ta.style.height = `${Math.min(ta.scrollHeight, max)}px`;
    ta.style.overflowY = ta.scrollHeight > max ? "auto" : "hidden";
  }, [value, hero, covered, isSlim, phone]);

  const model = CHAT_MODELS.find((m) => m.id === modelId) ?? CHAT_MODELS[0];
  const billing = useEntitlements();
  const proGrant = billing.data?.features.pro_chat ?? null;
  const proLeft = billing.data ? billing.data.meters.pro_messages.available : null;
  const canSend = !busy && (value.trim().length > 0 || attachments.length > 0);

  const setDragging = (on: boolean) => shellRef.current?.toggleAttribute("data-dragging", on);

  const proLock = proGrant && !proGrant.allowed ? proGrant.requiredPlan : null;
  const input = (
    <textarea
      ref={textareaRef}
      onFocus={() => setWriting(true)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (menuOpen) {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const step = e.key === "ArrowDown" ? 1 : -1;
            setPicked((i) => (i + step + commands.length) % commands.length);
            return;
          }
          if ((e.key === "Enter" && !e.shiftKey) || e.key === "Tab") {
            e.preventDefault();
            pick(commands[picked] ?? commands[0]);
            return;
          }
          if (e.key === "Escape") {
            e.preventDefault();
            setDismissed(true);
            return;
          }
        }
        // Physical keyboards can send with Enter. On phones, Enter inserts a
        // line break; the visible Send button avoids accidental sends.
        const composing = (e.nativeEvent as KeyboardEvent).isComposing || e.keyCode === 229;
        if (
          e.key === "Enter" &&
          !e.shiftKey &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !composing &&
          !window.matchMedia("(max-width: 767px)").matches
        ) {
          e.preventDefault();
          if (!streaming) onSend();
        }
        if (e.key === "Escape" && streaming) {
          e.preventDefault();
          onStop();
        }
      }}
      onPaste={(e) => {
        const files = Array.from(e.clipboardData?.files ?? []);
        if (files.length) {
          e.preventDefault();
          onAddFiles(files);
        }
      }}
      placeholder={placeholder}
      rows={1}
      aria-label="Message Mellox"
      aria-keyshortcuts="Enter Shift+Enter"
      aria-controls={menuOpen ? "mx-command-menu" : undefined}
      aria-activedescendant={menuOpen ? `mx-command-${commands[picked]?.id}` : undefined}
      className="mx-composer__input"
    />
  );
  const sendButton = (
    <motion.button
      type="button"
      onClick={() => (streaming ? onStop() : onSend())}
      disabled={!streaming && !canSend}
      aria-label={streaming ? "Stop" : "Send"}
      title={streaming ? "Stop (Esc)" : "Send (Enter)"}
      whileTap={{ scale: 0.9 }}
      className={cn("mx-send", streaming && "is-streaming", canSend && "is-ready")}
    >
      <AnimatePresence mode="wait" initial={false}>
        {streaming ? (
          <motion.span
            key="stop"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ duration: duration.fast }}
            className="block size-2.5 rounded-[3px] bg-current"
          />
        ) : (
          <motion.span
            key="send"
            initial={{ y: 6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -6, opacity: 0 }}
            transition={{ duration: duration.fast }}
            className="grid place-items-center"
          >
            <ArrowUp className="size-[18px]" strokeWidth={2.4} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );

  return (
    <div
      ref={shellRef}
      data-tour="chat"
      className={cn("mx-composer group/composer", hero && "mx-composer--hero")}
      data-slim={isSlim ? "" : undefined}
      data-phone={phone ? "" : undefined}
      onBlur={(e) => {
        // Leaving the box entirely folds it back; moving to its own tools doesn't.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setWriting(false);
      }}
      data-autopilot={autopilot && autopilot !== "off" ? autopilot : undefined}
      data-covered={covered ? "" : undefined}
      onDragEnter={(e) => {
        if (!e.dataTransfer?.types?.includes("Files")) return;
        e.preventDefault();
        dragCounter.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes("Files")) e.preventDefault();
      }}
      onDragLeave={() => {
        dragCounter.current -= 1;
        if (dragCounter.current <= 0) {
          dragCounter.current = 0;
          setDragging(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragCounter.current = 0;
        setDragging(false);
        if (e.dataTransfer?.files?.length) onAddFiles(e.dataTransfer.files);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) textareaRef.current?.focus();
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onAddFiles(e.target.files);
          e.currentTarget.value = "";
        }}
      />

      {phone ? (
        <>
          {(["photos", "camera"] as const).map((from) => (
            <input
              key={from}
              ref={from === "photos" ? photosRef : cameraRef}
              type="file"
              accept="image/*"
              multiple={from === "photos"}
              capture={from === "camera" ? "environment" : undefined}
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) onAddFiles(e.target.files);
                e.currentTarget.value = "";
              }}
            />
          ))}
          <ComposerSheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            onPickFiles={(from) =>
              (from === "photos"
                ? photosRef
                : from === "camera"
                  ? cameraRef
                  : fileInputRef
              ).current?.click()
            }
            models={CHAT_MODELS.map((m) => ({
              id: m.id,
              label: m.label,
              hint:
                m.id === "mellox-pro" && !proLock && proLeft !== null
                  ? `${m.hint} · ${proLeft} left`
                  : m.hint,
              lock: m.id === "mellox-pro" ? proLock : null,
            }))}
            modelId={model.id}
            onModel={(id) =>
              id === "mellox-pro" && proLock ? openFeatureUpgrade("pro_chat") : onModelChange(id)
            }
          />
        </>
      ) : null}

      {covered ? (
        <motion.div
          key="cover"
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: duration.slow, ease: ease.emphasized }}
          className="rounded-[inherit]"
        >
          {cover}
        </motion.div>
      ) : (
        <ComposerBody>
          <AnimatePresence initial={false}>
            {attachments.length > 0 ? (
              <motion.div
                key="attachments"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: duration.medium, ease: ease.emphasized }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap gap-2 px-3 pt-3">
                  <AnimatePresence initial={false}>
                    {attachments.map((a) => (
                      <AttachmentChip key={a.id} a={a} onRemove={() => onRemoveAttachment(a.id)} />
                    ))}
                  </AnimatePresence>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {phone ? null : input}

          {menuOpen ? (
            <ul
              id="mx-command-menu"
              role="listbox"
              aria-label="Shortcuts"
              className="ds-enter mx-2.5 mb-1.5 max-h-[min(264px,32dvh)] overflow-y-auto overscroll-contain rounded-2xl border border-border/60 bg-[var(--ds-well-bg)] p-1"
            >
              {commands.map((command, i) => (
                <li
                  key={command.id}
                  id={`mx-command-${command.id}`}
                  role="option"
                  aria-selected={i === picked}
                >
                  <button
                    type="button"
                    // Keep the caret in the box while choosing.
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setPicked(i)}
                    onClick={() => pick(command)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
                      i === picked ? "bg-foreground/[0.07]" : "hover:bg-foreground/[0.04]",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-foreground">
                        {command.label}
                      </span>
                      <span className="block truncate text-[12px] text-muted-foreground">
                        {command.hint}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] text-muted-foreground/80">
                      {command.group}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {phone ? (
            // One line, like the phone's own chat apps: plus, words, send.
            <div className="mx-composer__line">
              <button
                type="button"
                onClick={() => {
                  textareaRef.current?.blur();
                  setSheetOpen(true);
                }}
                className="mx-icon-btn"
                aria-label="Add or create"
                aria-haspopup="dialog"
              >
                <Plus className="size-6" />
              </button>
              {input}
              {streaming || canSend ? sendButton : null}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 px-2.5 pb-2.5 sm:flex-nowrap sm:group-data-[slim]/composer:shrink-0 sm:group-data-[slim]/composer:pb-0 sm:group-data-[slim]/composer:pl-0 sm:group-data-[slim]/composer:pr-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mx-icon-btn size-8 shrink-0"
                aria-label="Add files"
                title="Add files (PDF, Word, Excel, images, text)"
              >
                <Plus className="size-[18px]" />
              </button>
              {onCommand ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange(value.startsWith("/") ? "" : "/");
                    requestAnimationFrame(() => textareaRef.current?.focus());
                  }}
                  className="mx-icon-btn size-8 shrink-0"
                  aria-label="Shortcuts"
                  aria-expanded={menuOpen}
                  title="Shortcuts (type /)"
                >
                  <span className="text-[15px] font-semibold leading-none" aria-hidden>
                    /
                  </span>
                </button>
              ) : null}
              {toolbarSlot}

              <div className="ml-auto flex shrink-0 items-center gap-1.5">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="mx-model-btn"
                      aria-label={`Model: ${model.label}`}
                    >
                      <span className="sm:hidden">{model.shortLabel}</span>
                      <span className="hidden sm:inline">{model.label}</span>
                      <ChevronDown className="size-3.5 opacity-60 transition-transform group-data-[state=open]:rotate-180" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" sideOffset={8} className="w-56 p-1.5">
                    {CHAT_MODELS.map((m) => {
                      // Pro is a paid plan feature with a monthly message allowance.
                      const pro = m.id === "mellox-pro";
                      const lock =
                        pro && proGrant && !proGrant.allowed ? proGrant.requiredPlan : null;
                      return (
                        <DropdownMenuItem
                          key={m.id}
                          onSelect={() =>
                            lock ? openFeatureUpgrade("pro_chat") : onModelChange(m.id)
                          }
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-medium">{m.label}</div>
                            <div className="text-[11.5px] text-muted-foreground">
                              {pro && !lock && proLeft !== null
                                ? `${m.hint} · ${proLeft} left`
                                : m.hint}
                            </div>
                          </div>
                          {lock ? (
                            <PlanLock plan={lock} />
                          ) : m.id === model.id ? (
                            <Check className="size-4 text-primary-ink" />
                          ) : null}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>

                {sendButton}
              </div>
            </div>
          )}
        </ComposerBody>
      )}

      <div className="mx-composer__drop" aria-hidden>
        <Paperclip className="size-4" />
        Drop files to add them
      </div>
    </div>
  );
});

/**
 * The text box and its toolbar, fading in when the box is handed back. Its
 * height follows the content with an ease, so the slim pill opens into the
 * full box (and new lines grow it) instead of jumping a frame.
 */
function ComposerBody({ children }: { children: React.ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [height, setHeight] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    setHeight(el.offsetHeight);
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: duration.base }}
      // The height is a plain CSS transition between measured pixel values
      // (a Motion height animation from "auto" can stall and leave the box
      // invisible). clip, not hidden, with a margin: edge focus rings show.
      style={{
        height: height ?? undefined,
        transition:
          reduce || height === null ? undefined : "height 260ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className="rounded-[inherit] [overflow-clip-margin:6px] [overflow:clip]"
    >
      <div
        ref={inner}
        className="flex flex-col sm:group-data-[slim]/composer:flex-row sm:group-data-[slim]/composer:items-center"
      >
        {children}
      </div>
    </motion.div>
  );
}

function AttachmentChip({ a, onRemove }: { a: Attachment; onRemove: () => void }) {
  const Icon =
    a.kind === "image"
      ? FileImage
      : a.kind === "xlsx"
        ? FileSpreadsheet
        : a.kind === "pdf" || a.kind === "docx" || a.kind === "text"
          ? FileText
          : FileIcon;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: duration.base }}
      className={cn(
        "group/chip relative flex max-w-[220px] items-center gap-2 rounded-xl border py-1.5 pl-1.5 pr-2 text-[12px]",
        a.status === "error"
          ? "border-danger-border bg-danger-surface"
          : "border-border bg-muted/60",
      )}
      title={a.status === "error" ? a.error : `${a.name} · ${niceSize(a.size)}`}
    >
      {a.preview ? (
        <img src={a.preview} alt="" className="size-8 rounded-lg object-cover" />
      ) : (
        <span className="grid size-8 place-items-center rounded-lg bg-background text-muted-foreground">
          {a.status === "reading" ? (
            <span className="composer-skel-chip size-4" aria-hidden />
          ) : (
            <Icon className="size-4" />
          )}
        </span>
      )}
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate font-medium text-foreground">{a.name}</span>
        <span className="text-[11px] text-muted-foreground">
          {a.status === "reading"
            ? "Reading…"
            : a.status === "error"
              ? "Couldn't read"
              : `${a.kind.toUpperCase()} · ${niceSize(a.size)}`}
        </span>
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${a.name}`}
        className="absolute -right-1.5 -top-1.5 grid size-5 [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-2.5 place-items-center rounded-full border border-border bg-background text-muted-foreground opacity-0 shadow-sm transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover/chip:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <X className="size-3" />
      </button>
    </motion.div>
  );
}
