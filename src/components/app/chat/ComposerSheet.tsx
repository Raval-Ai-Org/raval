"use client";

// What the phone app's plus opens: add something, make something, or pick how
// hard Mox thinks. It keeps the message box itself to one line.
import { PlanLock } from "@/components/app/billing/billing-ui";
import { PhoneRow, PhoneSheet, SheetTile } from "@/components/mobile/PhoneSheet";
import {
  Autopilot,
  Camera,
  Check,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Paperclip,
  PenLine,
  Sparkles,
  Video,
  Zap,
} from "@/components/icons";
import { useOpenCreate } from "@/components/studio/use-open-create";
import { emitAppEvent } from "@/lib/app-events";
import type { PlanId } from "@/lib/billing/catalog";

export type PickFrom = "photos" | "camera" | "files";

export function ComposerSheet({
  open,
  onOpenChange,
  onPickFiles,
  models,
  modelId,
  onModel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPickFiles: (from: PickFrom) => void;
  models: { id: string; label: string; hint: string; lock: PlanId | null }[];
  modelId: string;
  onModel: (id: string) => void;
}) {
  const create = useOpenCreate();
  const videoLock = create.lockFor("video");
  // Close first, so what opens next is never under the sheet.
  const then = (next: () => void) => () => {
    onOpenChange(false);
    next();
  };
  return (
    <PhoneSheet open={open} onOpenChange={onOpenChange} title="Add or create">
      <div className="flex gap-2 pb-2">
        <SheetTile icon={ImageIcon} label="Photos" onClick={then(() => onPickFiles("photos"))} />
        <SheetTile icon={Camera} label="Camera" onClick={then(() => onPickFiles("camera"))} />
        <SheetTile icon={Paperclip} label="Files" onClick={then(() => onPickFiles("files"))} />
      </div>
      <div data-row-group>
        <PhoneRow
          icon={PenLine}
          label="Create post"
          line="One designed picture with its caption"
          onClick={then(() => create.open("image"))}
        />
        <PhoneRow
          icon={Layers}
          label="Create carousel"
          line="Slides that tell one story"
          onClick={then(() => create.open("carousel"))}
        />
        <PhoneRow
          icon={Video}
          label="Create video"
          line="A short clip from your idea"
          end={videoLock ? <PlanLock plan={videoLock} /> : undefined}
          onClick={then(() => create.open("video"))}
        />
        <PhoneRow
          icon={LayoutGrid}
          label="All formats"
          line="Stories, creator videos, ads, blogs"
          onClick={then(() => emitAppEvent("open:create-launcher"))}
        />
        <PhoneRow
          icon={Autopilot}
          label="Autopilot"
          line="Mox plans and makes your posts"
          onClick={then(() => emitAppEvent("open:autopilot"))}
        />
      </div>
      <div data-row-line className="mx-3 my-2 h-px bg-border/60" />
      <div data-row-group role="radiogroup" aria-label="Model">
        {models.map((m, i) => (
          <PhoneRow
            key={m.id}
            role="radio"
            aria-checked={m.id === modelId}
            icon={i === 0 ? Zap : Sparkles}
            label={m.label}
            line={m.hint}
            end={
              m.lock ? (
                <PlanLock plan={m.lock} />
              ) : m.id === modelId ? (
                <Check className="size-5 shrink-0" />
              ) : undefined
            }
            onClick={then(() => onModel(m.id))}
          />
        ))}
      </div>
    </PhoneSheet>
  );
}
