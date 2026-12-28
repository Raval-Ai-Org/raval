"use client";

// "Report this" on a piece or a reply the AI made: a reason, an optional note,
// and it reaches Mellox's support inbox. Works on every plan and role.
import { useState } from "react";
import { Flag } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useOptionalWorkspaceId } from "@/components/workspace/WorkspaceProvider";
import { authedFetch } from "@/lib/authed-fetch";
import {
  REPORT_EXCERPT_MAX,
  REPORT_NOTE_MAX,
  REPORT_REASONS,
  type ReportKind,
  type ReportReason,
} from "@/lib/content-report";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export function ReportContent({
  kind,
  reference,
  excerpt,
  className,
}: {
  kind: ReportKind;
  reference?: string;
  excerpt?: string;
  className?: string;
}) {
  const workspaceId = useOptionalWorkspaceId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (!workspaceId) return null;

  const send = async () => {
    if (!reason) return;
    setBusy(true);
    try {
      const response = await authedFetch("/api/content-reports", {
        method: "POST",
        workspaceId,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          kind,
          reference,
          reason,
          note: note.trim() || undefined,
          excerpt: excerpt?.slice(0, REPORT_EXCERPT_MAX),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "The report wasn't sent. Try again.");
      toast.success("Report sent", { description: "Thank you. Our team will look at it." });
      setOpen(false);
      setReason(null);
      setNote("");
    } catch (error) {
      toast.error("Couldn't send the report", {
        description: error instanceof Error ? error.message : "Try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={className} aria-label="Report this" title="Report this">
          <Flag className="size-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Report this</DialogTitle>
          <DialogDescription>
            What's wrong with it? This and what it says go to the Mellox team.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2" role="radiogroup" aria-label="Reason">
          {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={reason === key}
              onClick={() => setReason(key)}
              className={cn(
                "rounded-xl border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55",
                reason === key
                  ? "border-foreground font-medium"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {REPORT_REASONS[key]}
            </button>
          ))}
        </div>
        <Textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={REPORT_NOTE_MAX}
          placeholder="Anything else? (optional)"
          aria-label="Note"
        />
        <Button
          className="rounded-full"
          loading={busy}
          disabled={!reason}
          onClick={() => void send()}
        >
          Send report
        </Button>
      </DialogContent>
    </Dialog>
  );
}
