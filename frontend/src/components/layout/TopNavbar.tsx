import { useEffect } from "react";
import type { RefObject } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, ExternalLink, Menu, Plus } from "lucide-react";
import { ConnectionStatus } from "../ui/ConnectionStatus";
import { apiUrl } from "../../services/api";
import { navigation } from "./navigation";
export function TopNavbar({
  onMenu,
  menuRef,
}: {
  onMenu: () => void;
  menuRef: RefObject<HTMLButtonElement | null>;
}) {
  const { pathname } = useLocation();
  const title =
    navigation.find((n) => n.to === pathname)?.label ||
    (pathname.startsWith("/reports/") ? "Report details" : "Page not found");
  useEffect(() => {
    document.title = `${title} · RoadGuard AI`;
  }, [title]);
  return (
    <header className="topbar">
      <div className="breadcrumbs">
        <button
          className="icon-button mobile-menu"
          onClick={onMenu}
          ref={menuRef}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>
        <span className="breadcrumb-parent">Workspace</span>
        <ChevronRight size={14} className="breadcrumb-parent" />
        <span>{title}</span>
      </div>
      <div className="topbar-actions">
        <ConnectionStatus compact />
        <a
          className="icon-button docs-icon"
          href={apiUrl("/docs")}
          target="_blank"
          rel="noreferrer"
          aria-label="Open API documentation"
        >
          <ExternalLink size={17} />
        </a>
        <span className="topbar-divider" />
        <Link
          to="/report"
          className="button button-primary button-sm"
          aria-label="New report"
        >
          <Plus size={16} />
          <span>New report</span>
        </Link>
      </div>
    </header>
  );
}
