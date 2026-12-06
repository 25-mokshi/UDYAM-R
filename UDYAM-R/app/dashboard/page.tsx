import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { EmptyState, PageHeading, Status } from "@/components/ui";

export default function DashboardPage() {
  const { state, ready } = useUdyamStore();
  const publishedBriefs = state.briefs.filter(brief => brief.status === "published");
  const activeProjects = state.projects.filter(project => project.status !== "accepted");
  const acceptedProjects = state.projects.filter(project => project.status === "accepted");
  const listings = state.opportunities.filter(item => item.status === "published" && item.confirmedByPartner);
  const pendingReviews = state.projects.filter(project => project.status === "ready_for_review" && (state.profile?.role !== "reviewer" || project.reviewerName.toLowerCase() === state.profile.name.toLowerCase()));
  const pendingApplications = state.applications.filter(application => application.status === "pending");
  const role = state.profile?.role ?? "student";

  if (role === "reviewer") return <>
    <PageHeading eyebrow="REVIEW WORKSPACE" title="Work waiting for your review." detail="Assess submitted deliverables against the criteria agreed in each original brief." />
    <section className="stat-grid"><div className="stat-card"><span className="stat-label">AWAITING REVIEW</span><strong>{pendingReviews.length}</strong><span className="stat-note">Submitted deliverables</span></div><div className="stat-card"><span className="stat-label">ACCEPTED OUTCOMES</span><strong>{acceptedProjects.length}</strong><span className="stat-note">Recorded decisions</span></div><div className="stat-card"><span className="stat-label">ACTIVE PROJECTS</span><strong>{activeProjects.length}</strong><span className="stat-note">Across current briefs</span></div><div className="stat-card"><span className="stat-label">PUBLISHED BRIEFS</span><strong>{publishedBriefs.length}</strong><span className="stat-note">With named reviewers</span></div></section>
    <section className="panel role-work-panel"><div className="panel-heading"><div><h2>Your review queue</h2><p>Open a submission to inspect its handover, criteria, and feedback history.</p></div></div>{pendingReviews.length ? <div className="list-stack">{pendingReviews.map(project=><Link className="row-card" href={`/projects/${project.id}`} key={project.id}><div className="row-main"><span className="row-icon">✓</span><div className="row-copy"><h2>{project.title}</h2><p>{project.partnerName} · Team: {project.teamMembers.join(", ")}</p></div></div><div className="row-actions"><Status tone="amber">Awaiting review</Status><span className="text-link">Review handover →</span></div></Link>)}</div> : <EmptyState title="Your review queue is clear." detail={`A handover appears here after a student requests review. The reviewer name on the brief must match your account name (${state.profile?.name ?? ""}).`} />}</section>
  </>;

  if (role === "partner") return <>
    <PageHeading eyebrow="CLIENT REPRESENTATIVE WORKSPACE" title="Coordinate work from brief to handover." detail="Publish clear requests, review applications, assign teams, and keep delivery moving." action={<Link className="button" href="/client-representative">Open Client Representative desk <span>↗</span></Link>} />
    <section className="stat-grid"><div className="stat-card"><span className="stat-label">PUBLISHED BRIEFS</span><strong>{publishedBriefs.length}</strong><span className="stat-note">Visible to participants</span></div><div className="stat-card"><span className="stat-label">PENDING APPLICATIONS</span><strong>{pendingApplications.length}</strong><span className="stat-note">Awaiting a decision</span></div><div className="stat-card"><span className="stat-label">ACTIVE PROJECTS</span><strong>{activeProjects.length}</strong><span className="stat-note">Work in delivery</span></div><div className="stat-card"><span className="stat-label">ACCEPTED OUTCOMES</span><strong>{acceptedProjects.length}</strong><span className="stat-note">Reviewer sign-off recorded</span></div></section>
    <section className="panel role-work-panel"><div className="panel-heading"><div><h2>Client Representative actions</h2><p>Manage the full brief and assignment lifecycle.</p></div></div><div className="next-step-list"><Link className="next-step" href="/client-representative"><span className="step-number">01</span><span><strong>Create or publish a brief</strong><small>Define the request, reviewer, effort, and acceptance criteria.</small></span><b>→</b></Link><Link className="next-step" href="/client-representative"><span className="step-number">02</span><span><strong>Review participant applications</strong><small>Accept and assign participants to project teams.</small></span><b>→</b></Link><Link className="next-step" href="/projects"><span className="step-number">03</span><span><strong>Track project delivery</strong><small>Follow milestone check-ins and handovers.</small></span><b>→</b></Link></div></section>
  </>;

  if (role === "admin") return <>
    <PageHeading eyebrow="ADMINISTRATOR WORKSPACE" title="Platform overview." detail="Monitor briefs, applications, projects, reviews, and verified outcomes across Udyam." />
    <section className="stat-grid"><div className="stat-card"><span className="stat-label">ALL BRIEFS</span><strong>{state.briefs.length}</strong><span className="stat-note">{publishedBriefs.length} currently published</span></div><div className="stat-card"><span className="stat-label">APPLICATIONS</span><strong>{state.applications.length}</strong><span className="stat-note">{pendingApplications.length} awaiting decision</span></div><div className="stat-card"><span className="stat-label">PROJECTS</span><strong>{state.projects.length}</strong><span className="stat-note">{activeProjects.length} in progress</span></div><div className="stat-card"><span className="stat-label">ACCEPTED OUTCOMES</span><strong>{acceptedProjects.length}</strong><span className="stat-note">Reviewed and recorded</span></div></section>
    <div className="dashboard-columns"><section className="dashboard-main-section panel role-work-panel"><div className="panel-heading"><div><h2>Platform activity</h2><p>Current work moving through the Udyam lifecycle.</p></div></div><div className="admin-activity-list"><div><span>Draft briefs</span><b>{state.briefs.filter(item=>item.status === "draft").length}</b></div><div><span>Published briefs</span><b>{publishedBriefs.length}</b></div><div><span>Applications pending</span><b>{pendingApplications.length}</b></div><div><span>Submissions awaiting review</span><b>{state.projects.filter(item=>item.status === "ready_for_review").length}</b></div><div><span>Verified opportunity listings</span><b>{listings.length}</b></div></div></section><aside className="dashboard-side-section"><div className="section-heading"><div><h2>Administration</h2><p>Open the relevant workspace to inspect records.</p></div></div><div className="next-step-list"><Link className="next-step" href="/briefs"><span className="step-number">01</span><span><strong>Review all briefs</strong><small>Inspect published and draft requests.</small></span><b>→</b></Link><Link className="next-step" href="/projects"><span className="step-number">02</span><span><strong>Monitor projects</strong><small>Track active delivery and review status.</small></span><b>→</b></Link><Link className="next-step" href="/client-representative"><span className="step-number">03</span><span><strong>Open Client Representative desk</strong><small>Manage briefs and opportunity listings.</small></span><b>→</b></Link></div></aside></div>
  </>;

  return <>
    <PageHeading eyebrow="A PLACE FOR REAL WORK" title="A good place to begin." detail="Bring a clear request, agree what done looks like, and make the work visible." action={<Link className="button button-light button-small" href="/client-representative">Open Client Representative desk <span>↗</span></Link>} />
    <section className="welcome-panel">
      <div className="welcome-copy"><div className="welcome-eyebrow"><span /> THE WORK STARTS WITH A REAL ASK</div><h2>Skills grow when<br />someone needs them.</h2><p>Find a Client Representative-approved brief, work with a small team, and get feedback from the person who requested the work.</p><Link className="button welcome-button" href="/briefs">Browse open briefs <span>→</span></Link></div>
      <div className="welcome-still-life" aria-hidden="true"><div className="still-sun"/><div className="still-sheet"><i/><i/><i/></div><div className="still-leaf"/><span className="still-stitch">· · ·</span></div>
    </section>
    <section className="stat-grid" aria-label="Workspace overview">
      <div className="stat-card"><span className="stat-label">OPEN BRIEFS</span><strong>{ready ? publishedBriefs.length : "—"}</strong><span className="stat-note">Approved by Client Representative and reviewer</span></div>
      <div className="stat-card"><span className="stat-label">ACTIVE PROJECTS</span><strong>{ready ? activeProjects.length : "—"}</strong><span className="stat-note">With criteria and check-ins</span></div>
      <div className="stat-card"><span className="stat-label">ACCEPTED OUTCOMES</span><strong>{ready ? acceptedProjects.length : "—"}</strong><span className="stat-note">Only after reviewer sign-off</span></div>
      <div className="stat-card"><span className="stat-label">VERIFIED LISTINGS</span><strong>{ready ? listings.length : "—"}</strong><span className="stat-note">Confirmed by a named contact</span></div>
    </section>
    <div className="dashboard-columns">
      <section className="dashboard-main-section">
        <div className="section-heading"><div><h2>Open briefs</h2><p>Real requests, with the expectations written down.</p></div><Link className="text-link" href="/briefs">View all →</Link></div>
        {publishedBriefs.length ? <div className="brief-list">{publishedBriefs.slice(0,2).map(brief => <Link className="brief-card dashboard-brief" href={`/briefs/${brief.id}`} key={brief.id}><div className="brief-card-head"><span className="partner-mark">{brief.partnerName.slice(0,1).toUpperCase()}</span><Status tone="green">Client Representative confirmed</Status></div><h2>{brief.title}</h2><span className="partner-line">{brief.partnerName}</span><p className="brief-summary">{brief.deliverable}</p><div className="brief-card-bottom"><span>{brief.effortHours} hours · {brief.commitment}</span><strong>Read the brief ↗</strong></div></Link>)}</div> : <EmptyState title="The first brief sets the tone." detail="When a campus team, local enterprise, or community Client Representative confirms a real request and reviewer, it will appear here." href="/client-representative" action="Add a confirmed brief" />}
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
