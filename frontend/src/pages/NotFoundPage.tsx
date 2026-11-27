import { Link } from "react-router-dom";
import { ArrowLeft, RouteOff } from "lucide-react";
export function NotFoundPage() {
  return (
    <div className="page-content">
      <div className="not-found panel">
        <RouteOff size={48} />
        <p className="eyebrow">404 / A WRONG TURN</p>
        <h1>Let’s get you back on track.</h1>
        <p>
          This road doesn’t lead to a page. Your workspace is one turn away.
        </p>
        <Link to="/dashboard" className="button button-primary">
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
