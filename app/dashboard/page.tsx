import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { EmptyState, PageHeading, Status } from "@/components/ui";

export default function DashboardPage() {
  const { state, ready } = useUdyamStore();
  const publishedBriefs = state.briefs.filter(brief => brief.status === "published");
  const activeProjects = state.projects.filter(project => project.status !== "accepted");
  const acceptedProjects = state.projects.filter(project => project.status === "accepted");
  const listings = state.opportunities.filter(item => item.status === "published" && item.confirmedByPartner);

  return <>
    <PageHeading eyebrow="A PLACE FOR REAL WORK" title="A good place to begin." detail="Bring a clear request, agree what done looks like, and make the work visible." action={<Link className="button button-light button-small" href="/partner">Open partner desk <span>↗</span></Link>} />
    <section className="welcome-panel">
      <div className="welcome-copy"><div className="welcome-eyebrow"><span /> THE WORK STARTS WITH A REAL ASK</div><h2>Skills grow when<br />someone needs them.</h2><p>Find a partner-approved brief, work with a small team, and get feedback from the person who requested the work.</p><Link className="button welcome-button" href="/briefs">Browse open briefs <span>→</span></Link></div>
      <div className="welcome-still-life" aria-hidden="true"><div className="still-sun"/><div className="still-sheet"><i/><i/><i/></div><div className="still-leaf"/><span className="still-stitch">· · ·</span></div>
    </section>
    <section className="stat-grid" aria-label="Workspace overview">
      <div className="stat-card"><span className="stat-label">OPEN BRIEFS</span><strong>{ready ? publishedBriefs.length : "—"}</strong><span className="stat-note">Approved by partner and reviewer</span></div>
      <div className="stat-card"><span className="stat-label">ACTIVE PROJECTS</span><strong>{ready ? activeProjects.length : "—"}</strong><span className="stat-note">With criteria and check-ins</span></div>
      <div className="stat-card"><span className="stat-label">ACCEPTED OUTCOMES</span><strong>{ready ? acceptedProjects.length : "—"}</strong><span className="stat-note">Only after reviewer sign-off</span></div>
      <div className="stat-card"><span className="stat-label">VERIFIED LISTINGS</span><strong>{ready ? listings.length : "—"}</strong><span className="stat-note">Confirmed by a named contact</span></div>
    </section>
    <div className="dashboard-columns">
      <section className="dashboard-main-section">
        <div className="section-heading"><div><h2>Open briefs</h2><p>Real requests, with the expectations written down.</p></div><Link className="text-link" href="/briefs">View all →</Link></div>
        {publishedBriefs.length ? <div className="brief-list">{publishedBriefs.slice(0,2).map(brief => <Link className="brief-card dashboard-brief" href={`/briefs/${brief.id}`} key={brief.id}><div className="brief-card-head"><span className="partner-mark">{brief.partnerName.slice(0,1).toUpperCase()}</span><Status tone="green">Partner confirmed</Status></div><h2>{brief.title}</h2><span className="partner-line">{brief.partnerName}</span><p className="brief-summary">{brief.deliverable}</p><div className="brief-card-bottom"><span>{brief.effortHours} hours · {brief.commitment}</span><strong>Read the brief ↗</strong></div></Link>)}</div> : <EmptyState title="The first brief sets the tone." detail="When a campus team, local enterprise, or community partner confirms a real request and reviewer, it will appear here." href="/partner" action="Add a confirmed brief" />}
      </section>
      <aside className="dashboard-side-section">
        <div className="section-heading"><div><h2>Your next steps</h2><p>Keep the work moving, one clear action at a time.</p></div></div>
        <div className="next-step-list">
          <Link className="next-step" href="/briefs"><span className="step-number">01</span><span><strong>Read a brief closely</strong><small>Check scope, timing, and review commitment.</small></span><b>→</b></Link>
          <Link className="next-step" href="/projects"><span className="step-number">02</span><span><strong>Keep a useful check-in</strong><small>Record what moved and what needs help.</small></span><b>→</b></Link>
          <Link className="next-step" href="/portfolio"><span className="step-number">03</span><span><strong>Show reviewed work</strong><small>Accepted work carries its review context.</small></span><b>→</b></Link>
        </div>
        <div className="ethics-card"><span className="ethics-mark">✳</span><div><strong>No made-up client work.</strong><p>Udyam only calls work reviewed after a named reviewer has responded to the agreed criteria.</p></div></div>
      </aside>
    </div>
  </>;
}
