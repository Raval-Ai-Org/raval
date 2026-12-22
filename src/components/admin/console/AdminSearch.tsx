"use client";

// AdminSearch — one box for everything (Ctrl K / Cmd K): a page of the console,
// or a person, workspace or Studio job by name, website, email or id. It only
// lists pages this admin may open, and asks the server for people only when the
// role includes the lookup; without the right to see emails, an email finds
// nothing (the server decides).

import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Building2, Search, Users, Zap } from "@/components/icons";
import { searchPages, type AdminSection } from "@/lib/admin/nav";
import type { AdminLookup } from "@/lib/admin/types";
import { cn } from "@/lib/utils";
import { adminApi, errorMessage, query } from "./api";
import { ago } from "./format";

type Hit = {
  key: string;
  group: string;
  title: string;
  detail: string;
  href: string;
  icon: ReactNode;
};

const MIN = 3;

export function AdminSearch({
  open,
  onOpenChange,
  sections,
  canLookup,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sections: AdminSection[];
  canLookup: boolean;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const [settled, setSettled] = useState("");
  const typed = useDeferredValue(text.trim());

  // Ask the server only once the typing pauses.
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(typed), 250);
    return () => window.clearTimeout(timer);
  }, [typed]);
  useEffect(() => {
    if (!open) {
      setText("");
      setSettled("");
    }
  }, [open]);
  useEffect(() => setIndex(0), [typed]);

  const lookup = useQuery({
    queryKey: ["admin", "lookup", settled],
    queryFn: () => adminApi<AdminLookup>(`/api/admin/lookup${query({ q: settled })}`),
    enabled: open && canLookup && settled.length >= MIN,
    staleTime: 30_000,
  });

  const hits = useMemo<Hit[]>(() => {
    const pages: Hit[] = searchPages(sections, typed)
      .slice(0, typed ? 6 : 24)
      .map((tab) => ({
        key: `page:${tab.id}`,
        group: "Pages",
        title: tab.label,
        detail: tab.hint,
        href: tab.href,
        icon: <Search className="size-4" />,
      }));
    const found = typed.length >= MIN && settled === typed ? lookup.data : undefined;
    if (!found) return pages;
    return [
      ...found.users.map((user) => ({
        key: `user:${user.id}`,
        group: "People",
        title: user.name || user.email || "Unnamed person",
        detail: `${user.name && user.email ? `${user.email} · ` : ""}joined ${ago(user.createdAt)}`,
        href: `/admin/users/${user.id}`,
        icon: <Users className="size-4" />,
      })),
      ...found.workspaces.map((space) => ({
        key: `workspace:${space.id}`,
        group: "Workspaces",
        title: space.name,
        detail: `${space.domain ?? "No website"} · created ${ago(space.createdAt)}`,
        href: `/admin/workspaces/${space.id}`,
        icon: <Building2 className="size-4" />,
      })),
      ...found.jobs.map((job) => ({
        key: `job:${job.id}`,
        group: "Studio jobs",
        title: `${job.type} · ${job.status}`,
        detail: `Updated ${ago(job.updatedAt)}, opens its workspace`,
        href: `/admin/workspaces/${job.workspaceId}`,
        icon: <Zap className="size-4" />,
      })),
      ...pages,
    ];
  }, [sections, typed, settled, lookup.data]);

  const go = (hit: Hit | undefined) => {
    if (!hit) return;
    onOpenChange(false);
    router.push(hit.href);
  };
  const searching = canLookup && typed.length >= MIN && (settled !== typed || lookup.isFetching);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12vh] max-w-xl translate-y-0 gap-0 p-0 sm:p-0">
        <DialogTitle className="sr-only">Search the admin console</DialogTitle>
        <DialogDescription className="sr-only">
          Find a person, a workspace, a job or a page. Use the arrow keys and Enter.
        </DialogDescription>
        <label className="flex items-center gap-3 border-b border-border/60 px-5 py-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">Search</span>
          <input
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const step = event.key === "ArrowDown" ? 1 : -1;
                setIndex((i) => (hits.length ? (i + step + hits.length) % hits.length : 0));
              } else if (event.key === "Enter") {
                event.preventDefault();
                go(hits[index]);
              }
            }}
            placeholder={canLookup ? "Name, email, website, id or a page" : "Find a page"}
            role="combobox"
            aria-expanded="true"
            aria-controls="admin-search-results"
            aria-activedescendant={hits[index] ? `admin-hit-${index}` : undefined}
            className="min-w-0 flex-1 bg-transparent pr-8 text-[15px] outline-none placeholder:text-muted-foreground"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <ul
          id="admin-search-results"
          role="listbox"
          aria-label="Results"
          className="max-h-[56vh] overflow-y-auto p-2"
        >
          {hits.map((hit, i) => (
            <li key={hit.key} role="presentation">
              {hit.group !== hits[i - 1]?.group && (
                <p className="px-3 pb-1 pt-3 text-[11.5px] font-medium text-muted-foreground">
                  {hit.group}
                </p>
              )}
              <button
                type="button"
                id={`admin-hit-${i}`}
                role="option"
                aria-selected={i === index}
                tabIndex={-1}
                onMouseMove={() => setIndex(i)}
                onClick={() => go(hit)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left",
                  i === index && "bg-foreground/[0.06]",
                )}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground/[0.05] text-muted-foreground">
                  {hit.icon}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-medium">{hit.title}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">
                    {hit.detail}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {searching && (
            <li role="presentation" className="px-3 py-3 text-[12.5px] text-muted-foreground">
              Searching…
            </li>
          )}
          {!searching && lookup.error && settled === typed && typed.length >= MIN && (
            <li role="presentation" className="px-3 py-3 text-[12.5px] text-destructive">
              {errorMessage(lookup.error, "The search didn't work. Try again.")}
            </li>
          )}
          {!searching && !lookup.error && hits.length === 0 && (
            <li role="presentation" className="px-3 py-8 text-center text-[13px]">
              Nothing matches “{typed}”.
            </li>
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
