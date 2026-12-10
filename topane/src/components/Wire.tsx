import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Page body for one wireframe screen. */
export function Screen({ title, children, back }: { title: string; children: ReactNode; back?: { to: string; label: string } }) {
  return (
    <main className="wire">
      {back && (
        <Link to={back.to} className="crumb">
          ← {back.label}
        </Link>
      )}
      <h2>{title}</h2>
      {children}
    </main>
  );
}

/** Grey placeholder block. `label` is a short hint of what goes here. */
export function Box({ label, tall, wide, dashed, children }: { label?: string; tall?: boolean; wide?: boolean; dashed?: boolean; children?: ReactNode }) {
  const cls = ['box', tall && 'tall', wide && 'wide-block', dashed && 'dashed'].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      {label && <span>{label}</span>}
      {children}
    </div>
  );
}

/** Grey bars standing in for lines of text. */
export function Lines({ count = 3 }: { count?: number }) {
  return (
    <div className="lines" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`bar ${i === count - 1 ? 'short' : i % 2 ? 'mid' : ''}`} />
      ))}
    </div>
  );
}

/** Outlined button. Use `primary` on at most one button per screen. */
export function Btn({
  children,
  to,
  primary,
  block,
  small,
  onClick,
}: {
  children: ReactNode;
  to?: string;
  primary?: boolean;
  block?: boolean;
  small?: boolean;
  onClick?: () => void;
}) {
  const cls = ['btn', primary && 'primary', block && 'block', small && 'small'].filter(Boolean).join(' ');
  if (to) {
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick}>
      {children}
    </button>
  );
}

/** Field stand-in with a short label, such as "Search" or "Date". */
export function Field({ label }: { label: string }) {
  return <div className="field">{label}</div>;
}

export function Chip({ label }: { label: string }) {
  return <span className="chip">{label}</span>;
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="row">{children}</div>;
}

export function Grid({ children, cols }: { children: ReactNode; cols?: 2 | 3 }) {
  return <div className={`grid ${cols ? `cols-${cols}` : ''}`}>{children}</div>;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="note">{children}</p>;
}
