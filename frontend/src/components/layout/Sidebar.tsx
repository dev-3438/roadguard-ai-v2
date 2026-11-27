import { Link, NavLink } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  HeartHandshake,
  Layers3,
  X,
} from "lucide-react";
import { Logo } from "../ui/Logo";
import { apiUrl } from "../../services/api";
import { navigation } from "./navigation";
export function Sidebar({
  mobile = false,
  onClose,
}: {
  mobile?: boolean;
  onClose?: () => void;
}) {
  return (
    <div className="sidebar-inner">
      <div className="sidebar-brand">
        <Link to="/" aria-label="RoadGuard AI home">
          <Logo />
        </Link>
        {mobile && (
          <button
            className="icon-button"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X size={21} />
          </button>
        )}
      </div>
      <div className="workspace-switch">
        <span className="workspace-symbol">
          <Layers3 size={19} />
        </span>
        <div>
          CityFix workspace<small>Civic intelligence platform</small>
        </div>
      </div>
      <p className="nav-label">WORKSPACE</p>
      <nav aria-label="Workspace">
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink
            to={to}
            key={to}
            onClick={onClose}
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            <Icon size={19} strokeWidth={1.7} />
            <span>{label}</span>
            <ChevronRight size={14} />
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-note">
          <HeartHandshake size={21} />
          <h3>Better roads. Together.</h3>
          <p>Small reports can be the start of meaningful change.</p>
          <Link to="/report">
            Make a difference
            <ArrowUpRight size={14} />
          </Link>
        </div>
        <a
          href={apiUrl("/docs")}
          target="_blank"
          rel="noreferrer"
          className="docs-link"
        >
          <BookOpen size={16} />
          API documentation
          <ArrowUpRight size={14} />
        </a>
        <div className="sidebar-foot">
          <span className="workspace-avatar">RG</span>
          <div>
            Built for public good<small>CityFix Buildathon · MVP</small>
          </div>
          <span className="online-dot" />
        </div>
      </div>
    </div>
  );
}
