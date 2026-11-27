import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopNavbar } from "./TopNavbar";
import { ResponsiveMobileNavigation } from "./ResponsiveMobileNavigation";
export function AppLayout() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="desktop-sidebar" aria-label="Main navigation">
        <Sidebar />
      </aside>
      <ResponsiveMobileNavigation
        open={open}
        onClose={close}
        triggerRef={trigger}
      />
      <div className="main-shell" inert={open || undefined}>
        <TopNavbar menuRef={trigger} onMenu={() => setOpen(true)} />
        <main id="main-content" tabIndex={-1}>
          <Suspense
            fallback={<LoadingSpinner label="Opening your workspace…" />}
          >
            <Outlet />
          </Suspense>
        </main>
        <footer className="app-footer">
          <span>
            RoadGuard AI <span>·</span> Built for better streets.
          </span>
          <span>
            Independent civic technology <span>·</span> CityFix Buildathon
          </span>
        </footer>
      </div>
    </div>
  );
}
