import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { Sidebar } from "./Sidebar";
export function ResponsiveMobileNavigation({
  open,
  onClose,
  triggerRef,
}: {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const elements = () =>
      Array.from(ref.current?.querySelectorAll<HTMLElement>("a,button") || []);
    elements()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const items = elements();
        const first = items[0],
          last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const resize = () => {
      if (desktop.matches) onClose();
    };
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", resize);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", resize);
      triggerRef.current?.focus();
    };
  }, [open, onClose, triggerRef]);
  if (!open) return null;
  return (
    <div className="mobile-nav-layer">
      <div className="mobile-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        className="mobile-drawer"
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Main navigation"
      >
        <Sidebar mobile onClose={onClose} />
      </div>
    </div>
  );
}
