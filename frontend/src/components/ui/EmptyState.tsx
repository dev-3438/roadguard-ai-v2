import { Inbox } from "lucide-react";
import type { ReactNode } from "react";
export function EmptyState({
  title = "No reports yet",
  description = "Reports will appear here when they become available.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="state-block">
      <span className="state-icon">
        <Inbox size={25} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
