"use client";
// BottomSheet: the native <dialog> gives focus trapping, Escape to close, an inert page
// behind it and focus returning to the opener. We add the slide-up look (globals.css),
// a Close button, closing on a backdrop tap, drag-to-dismiss on the handle, and lifting
// the sheet above the on-screen keyboard on iPhones.
import { useEffect, useId, useRef, type ReactNode } from "react";

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

const DISMISS_DISTANCE_PX = 120;
const DISMISS_VELOCITY_PX_PER_MS = 0.11;
const MIN_FLICK_DISTANCE_PX = 10;

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ startY: number; startTime: number; pointerId: number } | null>(null);
  const closingFromProp = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) {
      closingFromProp.current = true;
      dialog.close();
    }
  }, [open]);

  // iOS Safari does not shrink the layout for the keyboard, so lift the sheet by the
  // part of the screen the keyboard covers. Android uses `interactive-widget` instead.
  useEffect(() => {
    const viewport = window.visualViewport;
    const dialog = dialogRef.current;
    if (!open || !viewport || !dialog) return;
    const update = () => {
      const covered = window.innerHeight - viewport.height - viewport.offsetTop;
      dialog.style.setProperty("--keyboard-inset", `${Math.max(0, covered)}px`);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      dialog.style.removeProperty("--keyboard-inset");
    };
  }, [open]);

  // The dialog's own close event is the only place that tells the parent, so Escape,
  // the Close button, a backdrop tap and a drag each report exactly once.
  function handleClose() {
    endDrag();
    if (closingFromProp.current) {
      closingFromProp.current = false;
      return;
    }
    onClose();
  }

  function dismiss() {
    dialogRef.current?.close();
  }

  function setDragOffset(px: number) {
    dialogRef.current?.style.setProperty("--sheet-drag", `${Math.max(0, px)}px`);
  }

  function endDrag() {
    drag.current = null;
    dialogRef.current?.style.removeProperty("transition");
    setDragOffset(0);
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (drag.current) return; // ignore a second finger
    drag.current = { startY: event.clientY, startTime: performance.now(), pointerId: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
    dialogRef.current?.style.setProperty("transition", "none");
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    setDragOffset(event.clientY - drag.current.startY);
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (start?.pointerId !== event.pointerId) return;
    const distance = event.clientY - start.startY;
    const velocity = distance / Math.max(1, performance.now() - start.startTime);
    endDrag();
    const flicked = distance > MIN_FLICK_DISTANCE_PX && velocity > DISMISS_VELOCITY_PX_PER_MS;
    if (distance > DISMISS_DISTANCE_PX || flicked) dismiss();
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby={titleId}
      onClose={handleClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className="glass sticky top-0 z-10 px-4 pt-2">
        <div
          aria-hidden
          className="mx-auto flex h-6 w-16 cursor-grab touch-none items-center justify-center md:hidden"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onLostPointerCapture={endDrag}
        >
          <span className="h-1.5 w-10 rounded-full bg-fill" />
        </div>
        <div className="flex items-center justify-between gap-4 pb-2">
          <h2 id={titleId} className="text-title3 font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={dismiss}
            className="min-h-tap min-w-tap rounded-full px-3 text-headline text-accent-text"
          >
            Close
          </button>
        </div>
      </div>
      <div className="pb-safe px-4 pt-3">{children}</div>
    </dialog>
  );
}
