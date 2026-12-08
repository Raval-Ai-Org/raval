"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronRight, Circle } from "@/components/ui/gemini-icons";

import { cn } from "@/lib/utils";

const DropdownMenuModalContext = React.createContext(true);

const DropdownMenu = ({
  modal = true,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) => (
  <DropdownMenuModalContext.Provider value={modal}>
    <DropdownMenuPrimitive.Root modal={modal} {...props} />
  </DropdownMenuModalContext.Provider>
);

const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

const DropdownMenuGroup = DropdownMenuPrimitive.Group;

const DropdownMenuPortal = DropdownMenuPrimitive.Portal;

const DropdownMenuSub = DropdownMenuPrimitive.Sub;

const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

const DropdownMenuSubTrigger = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    inset?: boolean;
  }
>(({ className, inset, children, ...props }, ref) => (
  <DropdownMenuPrimitive.SubTrigger
    ref={ref}
    className={cn(
      "flex min-w-0 cursor-default select-none items-center gap-2 [overflow-wrap:anywhere] rounded-xl px-2.5 py-2 text-[13.5px] font-medium outline-none focus:bg-[var(--ds-well-bg)] data-[state=open]:bg-[var(--ds-well-bg)] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
      inset && "pl-8",
      className,
    )}
    {...props}
  >
    {children}
    <ChevronRight className="ml-auto" />
  </DropdownMenuPrimitive.SubTrigger>
));
DropdownMenuSubTrigger.displayName = DropdownMenuPrimitive.SubTrigger.displayName;

const DropdownMenuSubContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, sideOffset = 4, collisionPadding = 8, ...props }, forwardedRef) => {
  const modal = React.useContext(DropdownMenuModalContext);
  const [content, setContent] = React.useState<HTMLDivElement | null>(null);
  const [overlapOffset, setOverlapOffset] = React.useState<number | null>(null);
  const setRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      setContent(node);
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
  const placeWithinViewport = React.useCallback(() => {
    const trigger = document.getElementById(content?.getAttribute("aria-labelledby") ?? "");
    if (!content || !trigger) return;
    const bounds = trigger.getBoundingClientRect();
    const width = content.offsetWidth;
    const margin = Math.max(8, typeof collisionPadding === "number" ? collisionPadding : 0);
    if (
      bounds.left - margin >= width + sideOffset ||
      window.innerWidth - bounds.right - margin >= width + sideOffset
    ) {
      setOverlapOffset(null);
      return;
    }
    // A phone cannot fit two menus side by side. Let the child overlap its
    // parent using Radix's offset, preserving its focus and keyboard handling.
    const left = Math.max(margin, Math.min(bounds.left, window.innerWidth - width - margin));
    setOverlapOffset(
      getComputedStyle(content).direction === "rtl"
        ? bounds.left - width - left
        : left - bounds.right,
    );
  }, [content, collisionPadding, sideOffset]);
  React.useLayoutEffect(() => {
    if (!content) return;
    placeWithinViewport();
    const observer = new ResizeObserver(placeWithinViewport);
    observer.observe(content);
    const trigger = document.getElementById(content.getAttribute("aria-labelledby") ?? "");
    if (trigger) observer.observe(trigger);
    window.addEventListener("resize", placeWithinViewport);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", placeWithinViewport);
    };
  }, [content, placeWithinViewport]);
  return (
    <DropdownMenuPrimitive.SubContent
      ref={setRef}
      sideOffset={overlapOffset ?? sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        "z-50 min-w-[8rem] max-w-[calc(100vw-1rem)] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto overflow-x-hidden overscroll-contain rounded-[20px] border border-[var(--ds-card-border)] bg-[var(--ds-frame-bg)] shadow-[var(--ds-pop-shadow)] p-1.5 text-popover-foreground duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=closed]:duration-[120ms] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-[0.97] data-[state=open]:zoom-in-[0.96] data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-dropdown-menu-content-transform-origin)",
        className,
      )}
      {...props}
      data-modal={modal ? "true" : "false"}
    />
  );
});
DropdownMenuSubContent.displayName = DropdownMenuPrimitive.SubContent.displayName;

const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => {
  const modal = React.useContext(DropdownMenuModalContext);
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        className={cn(
          "z-50 max-w-[calc(100vw-1rem)] max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[8rem] overscroll-contain overflow-y-auto overflow-x-hidden rounded-[20px] border border-[var(--ds-card-border)] bg-[var(--ds-frame-bg)] shadow-[var(--ds-pop-shadow)] p-1.5 text-popover-foreground duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=closed]:duration-[120ms]",
          "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-[0.97] data-[state=open]:zoom-in-[0.96] data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-dropdown-menu-content-transform-origin)",
          className,
        )}
        {...props}
        data-modal={modal ? "true" : "false"}
      />
    </DropdownMenuPrimitive.Portal>
  );
});
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;

const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean;
    /**
     * "destructive" tints the row and its icon red. Menus routinely hold one
     * irreversible action (delete, disconnect, revoke) and it should not look
     * identical to the safe ones above it.
     */
    variant?: "default" | "destructive";
  }
>(({ className, inset, variant = "default", ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    data-variant={variant}
    className={cn(
      "relative flex min-w-0 cursor-default select-none items-center gap-2 [overflow-wrap:anywhere] rounded-xl px-2.5 py-2 text-[13.5px] font-medium outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0",
      variant === "destructive"
        ? "text-danger focus:bg-danger-surface focus:text-danger"
        : "focus:bg-[var(--ds-well-bg)] focus:text-foreground",
      inset && "pl-8",
      className,
    )}
    {...props}
  />
));
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;

const DropdownMenuCheckboxItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) => (
  <DropdownMenuPrimitive.CheckboxItem
    ref={ref}
    className={cn(
      "relative flex cursor-default select-none items-center rounded-xl py-2 pl-8 pr-2 text-[13.5px] font-medium outline-none transition-colors focus:bg-[var(--ds-well-bg)] focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className,
    )}
    checked={checked}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.CheckboxItem>
));
DropdownMenuCheckboxItem.displayName = DropdownMenuPrimitive.CheckboxItem.displayName;

const DropdownMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
>(({ className, children, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioItem
    ref={ref}
    className={cn(
      "relative flex cursor-default select-none items-center rounded-xl py-2 pl-8 pr-2 text-[13.5px] font-medium outline-none transition-colors focus:bg-[var(--ds-well-bg)] focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className,
    )}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Circle className="h-2 w-2 fill-current" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.RadioItem>
));
DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName;

const DropdownMenuLabel = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn("px-2 py-1.5 text-sm font-semibold", inset && "pl-8", className)}
    {...props}
  />
));
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName;

const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-muted", className)}
    {...props}
  />
));
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;

const DropdownMenuShortcut = ({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) => {
  return (
    <span className={cn("ml-auto text-xs tracking-widest opacity-60", className)} {...props} />
  );
};
DropdownMenuShortcut.displayName = "DropdownMenuShortcut";

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
};
