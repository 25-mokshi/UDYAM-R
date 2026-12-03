"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useUdyamStore } from "@/components/store-provider";

const links = [
  { href: "/dashboard", label: "Overview", glyph: "⌂" },
  { href: "/briefs", label: "Find a brief", glyph: "◌" },
  { href: "/projects", label: "My projects", glyph: "▤" },
  { href: "/portfolio", label: "Portfolio", glyph: "▧" },
  { href: "/opportunities", label: "Opportunities", glyph: "↗" },
];

function activeFor(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, ready, storageAvailable, reset, update } = useUdyamStore();
  const publishedCount = state.briefs.filter(brief => brief.status === "published").length;

  useEffect(() => {
    if (!ready) return;
    if (!state.profile && pathname !== "/login" && pathname !== "/") router.replace("/login");
    if (state.profile && pathname === "/login") router.replace("/dashboard");
  }, [ready, state.profile, pathname, router]);

  if (pathname === "/login" || pathname === "/") return <>{children}</>;
  if (!ready || !state.profile) return <main className="entry-loading">Opening your workspace…</main>;

  function handleReset() {
    if (window.confirm("Clear Udyam data saved in this browser? This removes briefs, applications, projects, and local check-ins.")) reset();
  }

  function handleSignOut() {
    update(current => ({ ...current, profile: null }));
    router.replace("/login");
  }

  return (
    <div className="app-root">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-name">udyam<span>.</span><small>work that matters</small></span>
        </Link>
        <div className="side-section-label">LEARNING SPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map(link => (
            <Link key={link.href} className={`side-link ${activeFor(pathname, link.href) ? "active" : ""}`} href={link.href}>
              <span className="side-glyph" aria-hidden="true">{link.glyph}</span><span>{link.label}</span>
              {link.href === "/briefs" && publishedCount > 0 && <span className="nav-count">{publishedCount}</span>}
            </Link>
          ))}
          <Link className={`side-link partner-mobile-link ${activeFor(pathname, "/partner") ? "active" : ""}`} href="/partner"><span className="side-glyph" aria-hidden="true">＋</span><span>Partner desk</span></Link>
        </nav>
        <div className="side-section-label side-section-partners">PARTNER TOOLS</div>
        <nav className="side-nav" aria-label="Partner navigation">
          <Link className={`side-link ${activeFor(pathname, "/partner") ? "active" : ""}`} href="/partner">
            <span className="side-glyph" aria-hidden="true">＋</span><span>Partner desk</span>
          </Link>
        </nav>
        <div className="sidebar-spacer" />
        <div className="local-card">
          <div className="local-card-top"><span className="local-orb">◉</span><span className={`local-state ${storageAvailable ? "" : "storage-error"}`}><i />{storageAvailable ? "ON THIS DEVICE" : "STORAGE UNAVAILABLE"}</span></div>
          <strong>Your work stays close.</strong>
          <p>{storageAvailable ? "This frontend keeps its data in this browser. It is not shared across devices." : "This browser blocked local storage. Your changes may not remain after you leave."}</p>
        </div>
        <div className="profile-row"><span className="profile-avatar">{state.profile.name.slice(0,1).toUpperCase()}</span><span className="profile-copy">{state.profile.name}<small>{state.profile.role === "partner" ? state.profile.organization || "Partner workspace" : "Student workspace"}</small></span><button className="more-button" aria-label="Clear local data" onClick={handleReset}>···</button></div>
      </aside>

      <main className="main-column">
        <header className="topbar">
          <div className="topbar-left"><span className="crumb-dot" /><span>Udyam workspace</span><span className="crumb-separator">/</span><span className="crumb-current">{pathname === "/dashboard" ? "Overview" : pathname.split("/")[1]?.replaceAll("-", " ")}</span></div>
          <div className="topbar-right"><span className="today-label">A shared space for real, reviewed work</span><button className="reset-control" onClick={handleReset} aria-label="Clear local Udyam data">Reset</button><button className="topbar-avatar signout-avatar" onClick={handleSignOut} aria-label="Sign out">{state.profile.name.slice(0,1).toUpperCase()}</button></div>
        </header>
        {!storageAvailable && <div className="storage-banner" role="status">Browser storage is unavailable. Changes may only last until this tab closes.</div>}
        <div className="page-wrap">{children}</div>
        <footer className="app-footer"><span>Designed for work with real people and clear agreements.</span><span>UDYAM <b>·</b> FRONTEND</span></footer>
      </main>
    </div>
  );
}
