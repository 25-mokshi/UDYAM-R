import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useUdyamStore } from "@/components/store-provider";
import { Link } from "@/components/router-link";
import type { Notification } from "@/lib/models";

const learnerLinks = [
  { href: "/dashboard", label: "Overview", glyph: "⌂" },
  { href: "/briefs", label: "Find a brief", glyph: "◌" },
  { href: "/projects", label: "My projects", glyph: "▤" },
  { href: "/portfolio", label: "Portfolio", glyph: "▧" },
  { href: "/opportunities", label: "Opportunities", glyph: "↗" },
];
const reviewerLinks = [
  { href: "/dashboard", label: "Review queue", glyph: "✓" },
  { href: "/projects", label: "Assigned projects", glyph: "▤" },
];
const clientRepresentativeLinks = [
  { href: "/dashboard", label: "Overview", glyph: "⌂" },
  { href: "/client-representative", label: "Client Representative desk", glyph: "＋" },
  { href: "/client-representative#applications", label: "Application tracking", glyph: "✓" },
  { href: "/projects", label: "Project delivery", glyph: "▤" },
  { href: "/opportunities", label: "Opportunities", glyph: "↗" },
];
const adminLinks = [
  { href: "/dashboard", label: "Platform overview", glyph: "⌂" },
  { href: "/briefs", label: "All briefs", glyph: "◌" },
  { href: "/projects", label: "All projects", glyph: "▤" },
  { href: "/portfolio", label: "Outcomes", glyph: "▧" },
  { href: "/opportunities", label: "Opportunities", glyph: "↗" },
  { href: "/client-representative", label: "Client Representative desk", glyph: "＋" },
];

function activeFor(pathname: string, href: string, hash: string) {
  const [path, fragment] = href.split("#");
  if (pathname === path) return fragment ? hash === `#${fragment}` : !hash;
  return pathname.startsWith(`${path}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const { state, ready, reset, update } = useUdyamStore();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [toast, setToast] = useState<Notification | null>(null);
  const seenNotificationIds = useRef(new Set<string>());
  const notificationProfileKey = useRef("");
  const publishedCount = state.briefs.filter(brief => brief.status === "published").length;
  const links = state.profile?.role === "admin" ? adminLinks : state.profile?.role === "reviewer" ? reviewerLinks : state.profile?.role === "partner" ? clientRepresentativeLinks : learnerLinks;
  const notifications = state.profile ? state.notifications
    .filter(item => item.recipientRole === state.profile?.role && (!item.recipientEmail || item.recipientEmail === state.profile?.email?.trim().toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : [];
  const unreadCount = notifications.filter(item => !item.readAt).length;

  useEffect(() => {
    if (!ready || !state.profile) return;
    const profileKey = `${state.profile.role}:${state.profile.email?.trim().toLowerCase() ?? state.profile.name}`;
    if (notificationProfileKey.current !== profileKey) {
      notificationProfileKey.current = profileKey;
      seenNotificationIds.current = new Set(notifications.map(item => item.id));
      setToast(notifications.find(item => !item.readAt) ?? null);
      return;
    }
    const fresh = notifications.filter(item => !seenNotificationIds.current.has(item.id));
    if (fresh.length) {
      fresh.forEach(item => seenNotificationIds.current.add(item.id));
      setToast(fresh[fresh.length - 1]);
    }
  }, [ready, state.profile, state.notifications, notifications]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(current => current?.id === toast.id ? null : current), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!ready) return;
    if (!state.profile && pathname !== "/login" && pathname !== "/") navigate("/login", { replace: true });
    if (state.profile && pathname === "/login") navigate("/dashboard", { replace: true });
    if (state.profile && pathname === "/client-representative" && state.profile.role !== "partner" && state.profile.role !== "admin") navigate("/dashboard", { replace: true });
    if (state.profile && pathname === "/client-representative" && hash === "#applications") {
      window.requestAnimationFrame(() => document.getElementById("applications")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }, [ready, state.profile, pathname, hash, navigate]);

  if (pathname === "/login" || pathname === "/") return <>{children}</>;
  if (!ready || !state.profile) return <main className="entry-loading">Opening your workspace…</main>;

  function handleReset() {
    if (window.confirm("Clear the Udyam workspace? This removes briefs, applications, projects, milestones, check-ins, and notifications.")) reset();
  }

  function handleSignOut() {
    setProfileOpen(false);
    update(current => ({ ...current, profile: null }));
    navigate("/login", { replace: true });
  }

  function markNotificationRead(notificationId: string) {
    update(current => ({
      ...current,
      notifications: current.notifications.map(item => item.id === notificationId ? { ...item, readAt: item.readAt ?? new Date().toISOString() } : item),
    }));
    setNotificationOpen(false);
    setToast(null);
  }

  function markAllNotificationsRead() {
    const visibleIds = new Set(notifications.map(item => item.id));
    const readAt = new Date().toISOString();
    update(current => ({
      ...current,
      notifications: current.notifications.map(item => visibleIds.has(item.id) ? { ...item, readAt: item.readAt ?? readAt } : item),
    }));
  }

  return (
    <div className="app-root">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-name">udyam<span>.</span><small>work that matters</small></span>
        </Link>
        <div className="side-section-label">{state.profile.role === "admin" ? "ADMINISTRATION" : state.profile.role === "reviewer" ? "REVIEW WORKSPACE" : state.profile.role === "partner" ? "CLIENT REPRESENTATIVE WORKSPACE" : "LEARNING SPACE"}</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map(link => (
            <Link key={link.href} className={`side-link ${activeFor(pathname, link.href, hash) ? "active" : ""}`} href={link.href}>
              <span className="side-glyph" aria-hidden="true">{link.glyph}</span><span>{link.label}</span>
              {link.href === "/briefs" && publishedCount > 0 && <span className="nav-count">{publishedCount}</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="profile-row" aria-label="Profile">
          <span className="profile-avatar" aria-hidden="true">{state.profile.name.slice(0,1).toUpperCase()}</span>
          <span className="profile-copy">
            <strong>{state.profile.name}</strong>
            <small>{state.profile.email || "Email not provided"}</small>
            <small>{state.profile.organization || "Organization not provided"}</small>
          </span>
          <div className="profile-actions">
            <button className="profile-signout" onClick={handleSignOut}>Sign out</button>
            <button className="more-button" aria-label="Clear workspace data" onClick={handleReset}>···</button>
          </div>
        </div>
      </aside>

      <main className="main-column">
        <header className="topbar">
          <div className="topbar-left"><span className="crumb-dot" /><span>Udyam workspace</span><span className="crumb-separator">/</span><span className="crumb-current">{pathname === "/dashboard" ? "Overview" : pathname.split("/")[1]?.replaceAll("-", " ")}</span></div>
          <div className="topbar-right">
            <span className="today-label">A shared space for real, reviewed work</span>
            <button className="reset-control" onClick={handleReset} aria-label="Clear Udyam data">Reset</button>
            <div className="notification-menu">
              <button className="notification-bell" type="button" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} aria-expanded={notificationOpen} onClick={() => setNotificationOpen(open => !open)}>
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>{unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}
              </button>
              {notificationOpen && <section className="notification-popover" aria-label="Notifications">
                <div className="notification-popover-head"><div><strong>Notifications</strong><small>{unreadCount ? `${unreadCount} unread` : "You’re all caught up"}</small></div>{unreadCount > 0 && <button type="button" onClick={markAllNotificationsRead}>Mark all read</button>}</div>
                {notifications.length ? <div className="notification-list">{notifications.slice(0, 8).map(item => <Link className={`notification-item ${item.readAt ? "" : "unread"}`} href={item.href} key={item.id} onClick={() => markNotificationRead(item.id)}><span className="notification-unread-dot" /><span><strong>{item.title}</strong><small>{item.body}</small><time>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</time></span></Link>)}</div> : <p className="quiet-empty notification-empty">Updates about your work will appear here.</p>}
              </section>}
            </div>
            <div className="profile-menu">
              <button className="topbar-avatar signout-avatar" onClick={() => setProfileOpen(open => !open)} aria-label="Open profile" aria-expanded={profileOpen}>{state.profile.name.slice(0,1).toUpperCase()}</button>
              {profileOpen && <div className="profile-popover" aria-label="Profile details">
                <strong>{state.profile.name}</strong>
                <span>{state.profile.email || "Email not provided"}</span>
                <span>{state.profile.organization || "Organization not provided"}</span>
                <button className="profile-signout" onClick={handleSignOut}>Sign out</button>
              </div>}
            </div>
          </div>
        </header>
        <div className="page-wrap">{children}</div>
        <footer className="app-footer"><span>Designed for work with real people and clear agreements.</span><span>UDYAM <b>·</b> WORKSPACE</span></footer>
      </main>
      {toast && <div className="notification-toast" role="status"><span className="toast-mark" aria-hidden="true">•</span><div><strong>{toast.title}</strong><p>{toast.body}</p><Link href={toast.href} onClick={() => markNotificationRead(toast.id)}>Open update →</Link></div><button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}>×</button></div>}
    </div>
  );
}
