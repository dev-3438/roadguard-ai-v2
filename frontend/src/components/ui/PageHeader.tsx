import type { ReactNode } from "react";
interface Props {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}
export function PageHeader({
  eyebrow = "CITY INTELLIGENCE",
  title,
  description,
  actions,
}: Props) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
