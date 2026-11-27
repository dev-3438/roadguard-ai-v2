import { RefreshCw, TriangleAlert } from "lucide-react";
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state-block" role="alert">
      <span className="state-icon error">
        <TriangleAlert size={25} />
      </span>
      <h3>We couldn’t load the reports</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="button button-secondary" onClick={onRetry}>
          <RefreshCw size={15} />
          Try again
        </button>
      )}
    </div>
  );
}
