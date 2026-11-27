import { LoaderCircle } from "lucide-react";
export function LoadingSpinner({
  label = "Loading reports…",
}: {
  label?: string;
}) {
  return (
    <div className="state-block" role="status">
      <LoaderCircle className="spin" size={27} />
      <p>{label}</p>
    </div>
  );
}
