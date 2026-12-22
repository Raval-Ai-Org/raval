"use client";

// ExportPanel — the one way a list leaves the console as a file. A written
// reason is required (it is saved in the audit log with the export), the server
// builds the file, and people without the right to see emails get masked ones.

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download } from "@/components/icons";
import { dsGhostBtn } from "@/components/app/surface/buttons";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { adminApi, errorMessage } from "./api";
import { Field, textareaClass } from "./parts";

type Result = { filename: string; csv: string; rows: number; truncated: boolean };

function save(result: Result) {
  const url = URL.createObjectURL(new Blob([result.csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = result.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function ExportPanel({
  path,
  filter,
  what,
  disabled,
}: {
  path: string;
  filter: Record<string, unknown>;
  /** "the 24 people shown", for the sentence in the window. */
  what: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  const run = useMutation({
    mutationFn: () =>
      adminApi<Result>(path, { method: "POST", body: { ...filter, reason: reason.trim() } }),
    onSuccess: (result) => {
      save(result);
      toast.success(
        result.truncated
          ? `Saved the first ${result.rows.toLocaleString()} rows (more matched).`
          : `Saved ${result.rows.toLocaleString()} rows.`,
      );
      setOpen(false);
      setReason("");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <>
      <button
        type="button"
        className={cn(dsGhostBtn, "h-9 px-3 text-[12.5px]")}
        onClick={() => setOpen(true)}
        disabled={disabled}
      >
        <Download className="size-3.5" /> Export
      </button>
      <Dialog open={open} onOpenChange={(next) => !run.isPending && setOpen(next)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Export as CSV</DialogTitle>
            <DialogDescription>
              Saves {what} to a file. The export, your reason and your name go into the audit log.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (reason.trim().length >= 10) run.mutate();
            }}
          >
            <Field label="Why do you need it?" hint="At least 10 characters">
              <textarea
                className={textareaClass}
                value={reason}
                maxLength={300}
                autoFocus
                onChange={(event) => setReason(event.target.value)}
              />
            </Field>
            <Button type="submit" disabled={reason.trim().length < 10 || run.isPending}>
              {run.isPending ? "Preparing…" : "Export"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
