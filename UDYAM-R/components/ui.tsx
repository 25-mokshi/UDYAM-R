import { Link } from "@/components/router-link";

export function PageHeading({ eyebrow, title, detail, action }: { eyebrow: string; title: string; detail: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{detail}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}

export function EmptyState({ title, detail, href, action }: { title: string; detail: string; href?: string; action?: string }) {
  return <div className="empty-state"><span className="empty-mark" aria-hidden="true">✳</span><h2>{title}</h2><p>{detail}</p>{href && action && <Link className="button" href={href}>{action}<span>→</span></Link>}</div>;
}

export function Status({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "green" | "amber" | "coral" }) {
  return <span className={`status status-${tone}`}><i />{children}</span>;
}

export function FormError({ children }: { children?: string }) {
  return children ? <p className="form-error" role="alert">{children}</p> : null;
}

export function LocalNotice({ children }: { children: React.ReactNode }) {
  return <div className="local-notice"><span aria-hidden="true">◉</span><p>{children}</p></div>;
}
