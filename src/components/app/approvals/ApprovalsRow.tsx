"use client";

// "Ready for your OK": the posts Mox made that wait for a person, at the top
// of Home. One component for the web and both phone apps. On a phone each post
// is a card to swipe through; on a wide canvas the picture sits beside the
// words. Presentational: ChatPanel wires it, `/home-lab?scene=waiting` draws it.
import { Check, ChevronRight, Layers, Pencil, Play } from "@/components/icons";
import {
  PlatformAppIcon,
  isPlatformAppIconId,
  platformAppIconLabel,
} from "@/components/brand/PlatformAppIcon";
import { goesOut, type WaitingPost, type WaitingPosts } from "@/lib/approvals/waiting";
import { STUDIO_FORMATS, isStudioType } from "@/lib/studio/formats";
import { cn } from "@/lib/utils";
import { dsFocus, dsGhostBtn, dsInkBtn } from "../surface/buttons";

export type ApprovalsRowProps = {
  list: WaitingPosts;
  onApprove: (post: WaitingPost) => void;
  onSkip: (post: WaitingPost) => void;
  /** Opens the whole post, to read all of it or change it. */
  onOpen: (post: WaitingPost) => void;
  onSeeAll?: () => void;
  className?: string;
};

export function ApprovalsRow({
  list,
  onApprove,
  onSkip,
  onOpen,
  onSeeAll,
  className,
}: ApprovalsRowProps) {
  if (!list.posts.length) return null;
  const many = list.posts.length > 1;
  return (
    <section aria-label="Ready for your OK" data-approvals className={cn("@container", className)}>
      <div className="flex h-11 items-center justify-between gap-3 px-1">
        <h3 className="flex min-w-0 items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
          <span className="truncate">Ready for your OK</span>
          <span
            data-approvals-count
            className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-foreground px-1.5 text-[12px] font-semibold tabular-nums text-background"
          >
            {list.total}
          </span>
        </h3>
        {onSeeAll && list.total > 1 ? (
          <button
            type="button"
            onClick={onSeeAll}
            className={cn(
              dsFocus,
              "inline-flex !h-11 shrink-0 items-center gap-0.5 rounded-full pl-3 pr-1 text-[13.5px] font-medium text-muted-foreground",
            )}
          >
            See all
            <ChevronRight className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>
      <ul className="-mx-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] @2xl:gap-4">
        {list.posts.map((post) => (
          <li
            key={post.actionId}
            className={cn(
              "flex shrink-0 snap-start",
              many ? "w-[calc(100%-2.25rem)]" : "w-full",
              // Two at a time, on the same columns as the cards under them.
              "@2xl:w-[calc(50%-0.5rem)]",
            )}
          >
            <ApprovalCard
              post={post}
              canEdit={list.canEdit}
              onApprove={() => onApprove(post)}
              onSkip={() => onSkip(post)}
              onOpen={() => onOpen(post)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ApprovalCard({
  post,
  canEdit,
  onApprove,
  onSkip,
  onOpen,
}: {
  post: WaitingPost;
  canEdit: boolean;
  onApprove: () => void;
  onSkip: () => void;
  onOpen: () => void;
}) {
  const { media } = post;
  const platform = post.platform && isPlatformAppIconId(post.platform) ? post.platform : null;
  const format =
    post.contentType && isStudioType(post.contentType)
      ? STUDIO_FORMATS[post.contentType].label
      : "Post";
  return (
    <article
      data-approval
      aria-label={post.title}
      className="flex w-full min-w-0 flex-col overflow-hidden rounded-[24px] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] @2xl:h-[212px] @2xl:flex-row"
    >
      {media ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`See the whole post: ${post.title}`}
          className={cn(
            dsFocus,
            // The picture whole, never cut: what goes out is what is approved.
            "relative h-[clamp(150px,calc(100dvh-575px),340px)] w-full shrink-0 bg-[var(--ds-well-bg)] @2xl:h-full @2xl:w-[132px] @4xl:w-[172px]",
          )}
        >
          {media.kind === "video" ? (
            <>
              <video
                src={`${media.url}#t=0.5`}
                muted
                playsInline
                preload="metadata"
                className="size-full object-contain"
              />
              <span className="absolute inset-0 m-auto grid size-11 place-items-center rounded-full bg-black/55 text-white">
                <Play className="size-5 fill-current" aria-hidden />
              </span>
            </>
          ) : (
            <img src={media.url} alt="" className="size-full object-contain" />
          )}
          {media.count > 1 ? (
            <span className="absolute right-2.5 top-2.5 inline-flex h-6 items-center gap-1 rounded-full bg-black/60 px-2 text-[12px] font-medium tabular-nums text-white">
              <Layers className="size-3.5" aria-hidden />
              {media.count}
            </span>
          ) : null}
        </button>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          {platform ? (
            <span role="img" aria-label={platformAppIconLabel(platform)} className="shrink-0">
              <PlatformAppIcon platform={platform} size={20} className="shadow-none" />
            </span>
          ) : null}
          <span className="truncate">
            {format} · {goesOut(post.plannedFor)}
          </span>
        </p>
        <button
          type="button"
          onClick={onOpen}
          className={cn(dsFocus, "mt-2 min-w-0 rounded-lg text-left")}
        >
          <span className="line-clamp-1 text-[15px] font-semibold leading-5">{post.title}</span>
          {post.words ? (
            <span
              className={cn(
                "mt-1 text-[14px] leading-5 text-muted-foreground",
                media ? "line-clamp-2" : "line-clamp-6 @2xl:line-clamp-4",
              )}
            >
              {post.words}
            </span>
          ) : null}
        </button>
        {canEdit ? (
          <div className="mt-auto flex items-center gap-2 pt-3.5">
            <button
              type="button"
              onClick={onApprove}
              className={cn(dsInkBtn, "!h-11 min-w-0 flex-1 px-4 text-[14px] @2xl:!h-10 @2xl:px-3")}
            >
              <Check className="size-4 @2xl:hidden @4xl:block" aria-hidden />
              Approve
            </button>
            <button
              type="button"
              onClick={onSkip}
              className={cn(dsGhostBtn, "!h-11 px-4 text-[14px] @2xl:!h-10")}
            >
              Skip
            </button>
            <button
              type="button"
              onClick={onOpen}
              aria-label="Edit"
              title="Edit"
              className={cn(dsGhostBtn, "size-11 shrink-0 @2xl:size-10")}
            >
              <Pencil className="size-4" aria-hidden />
            </button>
          </div>
        ) : (
          <p className="mt-auto pt-3.5 text-[13px] text-muted-foreground">
            An editor in your team can approve this.
          </p>
        )}
      </div>
    </article>
  );
}
