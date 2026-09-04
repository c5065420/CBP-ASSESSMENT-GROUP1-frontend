import type { ReactNode } from "react";

interface CardProps {
  title?: string;
  cardsub?: string;
  /** Right-aligned actions rendered in the card head. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Card — ports the .card styles from coldline_prototype.html (lines 91-95):
 * surface background, line border, 10px radius, 22px padding.
 */
export default function Card({
  title,
  cardsub,
  actions,
  children,
  className = "",
}: CardProps) {
  return (
    <section
      className={`rounded-[10px] border border-line bg-surface p-[22px] ${className}`}
    >
      {(title || actions) && (
        <header className="mb-1 flex items-start gap-3">
          <div>
            {title && (
              <h2 className="font-display text-[17px] font-bold text-text">
                {title}
              </h2>
            )}
            {cardsub && <p className="text-[11.5px] text-muted">{cardsub}</p>}
          </div>
          {actions && (
            <div className="ml-auto flex items-center gap-2">{actions}</div>
          )}
        </header>
      )}
      {children}
    </section>
  );
}

/*
 * Example:
 *   <Card title="Active shipments" cardsub="Select a row to open the detail view"
 *         actions={<Button size="sm">New shipment</Button>}>
 *     <table>…</table>
 *   </Card>
 */
