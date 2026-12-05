import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useUdyamStore } from "@/components/store-provider";
import { Link } from "@/components/router-link";

const learnerLinks = [
  { href: "/dashboard", label: "Overview", glyph: "⌂" },
  { href: "/briefs", label: "Find a brief", glyph: "◌" },
  { href: "/projects", label: "My projects", glyph: "▤" },
  { href: "/portfolio", label: "Portfolio", glyph: "▧" },
  { href: "/opportunities", label: "Opportunities", glyph: "↗" },
];
const reviewerLinks = [
  { href: "/dashboard", label: "Overview", glyph: "⌂" },
  { href: "/projects", label: "Review queue", glyph: "✓" },
];
const operatorLinks = [
  { href: "/dashboard", label: "Overview", glyph: "⌂" },
  { href: "/partner", label: "Briefs & applications", glyph: "＋" },
  { href: "/projects", label: "Project delivery", glyph: "▤" },
  { href: "/opportunities", label: "Opportunities", glyph: "↗" },
];
const adminLinks = [
  { href: "/dashboard", label: "Platform overview", glyph: "⌂" },
  { href: "/briefs", label: "All briefs", glyph: "◌" },
  { href: "/projects", label: "All projects", glyph: "▤" },
  { href: "/portfolio", label: "Outcomes", glyph: "▧" },
  { href: "/opportunities", label: "Opportunities", glyph: "↗" },
  { href: "/partner", label: "Partner desk", glyph: "＋" },
];

function activeFor(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { state, ready, reset, update } = useUdyamStore();
  const [profileOpen, setProfileOpen] = useState(false);
  const publishedCount = state.briefs.filter(brief => brief.status === "published").length;
  const links = state.profile?.role === "admin" ? adminLinks : state.profile?.role === "reviewer" ? reviewerLinks : state.profile?.role === "partner" ? operatorLinks : learnerLinks;

  useEffect(() => {
    if (!ready) return;
    if (!state.profile && pathname !== "/login" && pathname !== "/") navigate("/login", { replace: true });
    if (state.profile && pathname === "/login") navigate("/dashboard", { replace: true });
  }, [ready, state.profile, pathname, navigate]);

  if (pathname === "/login" || pathname === "/") return <>{children}</>;
  if (!ready || !state.profile) return <main className="entry-loading">Opening your workspace…</main>;

  function handleReset() {
    if (window.confirm("Clear the Udyam workspace? This removes briefs, applications, projects, and check-ins.")) reset();
  }

  function handleSignOut() {
    setProfileOpen(false);
    update(current => ({ ...current, profile: null }));
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-root">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-name">udyam<span>.</span><small>work that matters</small></span>
        </Link>
        <div className="side-section-label">{state.profile.role === "admin" ? "ADMINISTRATION" : state.profile.role === "reviewer" ? "REVIEW WORKSPACE" : state.profile.role === "partner" ? "OPERATOR WORKSPACE" : "LEARNING SPACE"}</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map(link => (
            <Link key={link.href} className={`side-link ${activeFor(pathname, link.href) ? "active" : ""}`} href={link.href}>
              <span className="side-glyph" aria-hidden="true">{link.glyph}</span><span>{link.label}</span>
              {link.href === "/briefs" && publishedCount > 0 && <span className="nav-count">{publishedCount}</span>}
            </Link>
          ))}
          {state.profile.role === "student" && <Link className={`side-link partner-mobile-link ${activeFor(pathname, "/partner") ? "active" : ""}`} href="/partner"><span className="side-glyph" aria-hidden="true">＋</span><span>Partner desk</span></Link>}
        </nav>
        {state.profile.role === "student" && <><div className="side-section-label side-section-partners">PARTNER TOOLS</div><nav className="side-nav" aria-label="Partner navigation"><Link className={`side-link ${activeFor(pathname, "/partner") ? "active" : ""}`} href="/partner"><span className="side-glyph" aria-hidden="true">＋</span><span>Partner desk</span></Link></nav></>}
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
    </div>
  );
}
