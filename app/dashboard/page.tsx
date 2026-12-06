import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { EmptyState, PageHeading, Status } from "@/components/ui";
import { createId, createNotification, isBriefReviewer, isAssignedReviewer, isProjectClientRepresentative, isProjectStudent, type Project } from "@/lib/models";

export default function DashboardPage() {
  const { state, ready, update } = useUdyamStore();
  const publishedBriefs = state.briefs.filter(brief => brief.status === "published");
  const listings = state.opportunities.filter(item => item.status === "published" && item.confirmedByPartner);
  const role = state.profile?.role ?? "student";
  const partnerEmail = state.profile?.email?.trim().toLowerCase();
  const partnerBriefs = state.briefs.filter(brief => brief.clientEmail
    ? brief.clientEmail.trim().toLowerCase() === partnerEmail
    : brief.partnerName === state.profile?.organization);
  const partnerBriefIds = new Set(partnerBriefs.map(brief => brief.id));
  const partnerProjects = state.projects.filter(project => isProjectClientRepresentative(project, state.profile) || (!project.clientEmail && partnerBriefIds.has(project.briefId)));
  const dashboardProjects = role === "student"
    ? state.projects.filter(project => isProjectStudent(project, state.profile))
    : role === "reviewer"
      ? state.projects.filter(project => isAssignedReviewer(project, state.profile))
      : role === "partner" ? partnerProjects : state.projects;
  const activeProjects = dashboardProjects.filter(project => project.status !== "accepted");
  const acceptedProjects = dashboardProjects.filter(project => project.status === "accepted");
  const pendingReviews = dashboardProjects.filter(project => project.status === "ready_for_review" && (role !== "reviewer" || isAssignedReviewer(project, state.profile)));
  const reviewerApplications = state.applications.filter(application => application.status === "pending" && state.briefs.some(brief => brief.id === application.briefId && isBriefReviewer(brief, state.profile)));
  const pendingApplications = state.applications.filter(application => application.status === "pending");
  const partnerPendingApplications = state.applications.filter(application => application.status === "pending" && partnerBriefIds.has(application.briefId));

  function decideApplication(applicationId: string, decision: "accepted" | "declined") {
    const application = state.applications.find(item => item.id === applicationId);
    const brief = application ? state.briefs.find(item => item.id === application.briefId) : undefined;
    if (!application || !brief || application.status !== "pending" || !isBriefReviewer(brief, state.profile)) return;
    const existingProject = state.projects.find(item => item.briefId === brief.id && item.status === "in_progress");
    const projectId = decision === "accepted" ? existingProject?.id ?? createId() : undefined;
    const project: Project | undefined = decision === "accepted" && !existingProject && projectId ? {
      id: projectId,
      briefId: brief.id,
      title: brief.title,
      partnerName: brief.partnerName,
      briefContext: brief.context,
      deliverable: brief.deliverable,
      learnerName: application.learnerName,
      learnerEmail: application.learnerEmail,
      teamEmails: application.learnerEmail ? [application.learnerEmail] : [],
      teamMembers: [application.learnerName],
      reviewerName: brief.reviewerName,
      reviewerEmail: brief.reviewerEmail,
      clientEmail: brief.clientEmail,
      reviewerCommitment: brief.reviewerCommitment,
      acceptanceCriteria: brief.acceptanceCriteria.map((label, index) => ({ id: `${brief.id}-${index}`, label, complete: false })),
      milestones: (brief.milestones ?? []).map(milestone => ({ ...milestone, status: "pending", updates: [] })),
      checkIns: [],
      feedback: [],
      deliverableUrl: "",
      status: "in_progress",
      createdAt: new Date().toISOString(),
    } : undefined;
    update(current => ({
      ...current,
      projects: project ? [project, ...current.projects] : existingProject && decision === "accepted" ? current.projects.map(item => item.id === existingProject.id ? {
        ...item,
        teamMembers: [...new Set([...item.teamMembers, application.learnerName])],
        teamEmails: [...new Set([...(item.teamEmails ?? []), ...(application.learnerEmail ? [application.learnerEmail] : [])])],
      } : item) : current.projects,
      applications: current.applications.map(item => item.id === applicationId ? { ...item, status: decision, projectId } : item),
      notifications: [
        ...current.notifications,
        createNotification(
          "student",
          application.learnerEmail,
          decision === "accepted" ? "You’ve been assigned a project" : "Application update",
          decision === "accepted" ? `${brief.title} is now in your projects.` : `Your application for ${brief.title} was not selected.`,
          projectId ? `/projects/${projectId}` : "/dashboard",
          projectId,
        ),
        createNotification(
          "partner",
          brief.clientEmail,
          decision === "accepted" ? "A student was assigned to your brief" : "Application decision recorded",
          decision === "accepted" ? `${application.learnerName} was assigned to ${brief.title}.` : `The application for ${brief.title} was declined by the reviewer.`,
          projectId ? `/projects/${projectId}` : "/client-representative",
          projectId,
        ),
      ],
    }));
  }

  if (role === "reviewer") return <>
    <PageHeading eyebrow="REVIEW WORKSPACE" title="Applications and work assigned to you." detail="Review eligible student applications, assign project teams, then assess completed deliverables against the agreed criteria." />
    <section className="stat-grid"><div className="stat-card"><span className="stat-label">APPLICATIONS TO DECIDE</span><strong>{reviewerApplications.length}</strong><span className="stat-note">Only briefs assigned to you</span></div><div className="stat-card"><span className="stat-label">AWAITING FINAL REVIEW</span><strong>{pendingReviews.length}</strong><span className="stat-note">Submitted deliverables</span></div><div className="stat-card"><span className="stat-label">ACCEPTED OUTCOMES</span><strong>{acceptedProjects.filter(project => isAssignedReviewer(project, state.profile)).length}</strong><span className="stat-note">Your recorded decisions</span></div><div className="stat-card"><span className="stat-label">ACTIVE PROJECTS</span><strong>{activeProjects.filter(project => isAssignedReviewer(project, state.profile)).length}</strong><span className="stat-note">Across briefs assigned to you</span></div></section>
    <section className="panel role-work-panel"><div className="panel-heading"><div><h2>Applications awaiting your decision</h2><p>Approve a student to create or join the project team, or decline the application.</p></div></div>{reviewerApplications.length ? <div className="list-stack">{reviewerApplications.map(application => {
      const brief = state.briefs.find(item => item.id === application.briefId);
      if (!brief) return null;
      return <article className="row-card reviewer-application" key={application.id}><div className="row-copy"><h2>{application.learnerName} · {brief.title}</h2><p>{application.contribution}</p><small>{brief.partnerName} · {new Date(application.createdAt).toLocaleDateString()}</small></div><div className="row-actions"><button className="button button-light button-small" type="button" onClick={() => decideApplication(application.id, "declined")}>Decline</button><button className="button button-small" type="button" onClick={() => decideApplication(application.id, "accepted")}>Approve & assign</button></div></article>;
    })}</div> : <p className="quiet-empty">No applications are waiting for your decision.</p>}</section>
    <section className="panel role-work-panel"><div className="panel-heading"><div><h2>Your review queue</h2><p>Open a submission to inspect its handover, criteria, and feedback history.</p></div></div>{pendingReviews.length ? <div className="list-stack">{pendingReviews.map(project=><Link className="row-card" href={`/projects/${project.id}`} key={project.id}><div className="row-main"><span className="row-icon">✓</span><div className="row-copy"><h2>{project.title}</h2><p>{project.partnerName} · Team: {project.teamMembers.join(", ")}</p></div></div><div className="row-actions"><Status tone="amber">Awaiting review</Status><span className="text-link">Review handover →</span></div></Link>)}</div> : <EmptyState title="Your review queue is clear." detail={`A handover appears here after a student requests review for the reviewer email assigned to your account (${state.profile?.email ?? ""}).`} />}</section>
  </>;

  if (role === "partner") return <>
    <PageHeading eyebrow="CLIENT REPRESENTATIVE WORKSPACE" title="Coordinate work from brief to handover." detail="Publish a real request and milestones, then follow reviewer-assigned work through delivery." action={<Link className="button" href="/client-representative">Open Client Representative desk <span>↗</span></Link>} />
    <section className="stat-grid"><div className="stat-card"><span className="stat-label">PUBLISHED BRIEFS</span><strong>{partnerBriefs.filter(brief => brief.status === "published").length}</strong><span className="stat-note">Visible to participants</span></div><div className="stat-card"><span className="stat-label">PENDING APPLICATIONS</span><strong>{partnerPendingApplications.length}</strong><span className="stat-note">Awaiting your named reviewer</span></div><div className="stat-card"><span className="stat-label">ACTIVE PROJECTS</span><strong>{partnerProjects.filter(project => project.status !== "accepted").length}</strong><span className="stat-note">Work in delivery</span></div><div className="stat-card"><span className="stat-label">ACCEPTED OUTCOMES</span><strong>{partnerProjects.filter(project => project.status === "accepted").length}</strong><span className="stat-note">Reviewer sign-off recorded</span></div></section>
    <section className="panel role-work-panel"><div className="panel-heading"><div><h2>Client Representative actions</h2><p>Manage the brief and follow the project lifecycle.</p></div></div><div className="next-step-list"><Link className="next-step" href="/client-representative"><span className="step-number">01</span><span><strong>Create or publish a brief</strong><small>Define the request, milestones, reviewer name, and email.</small></span><b>→</b></Link><Link className="next-step" href="/client-representative#applications"><span className="step-number">02</span><span><strong>Track applications</strong><small>Your named reviewer approves applications and assigns the project.</small></span><b>→</b></Link><Link className="next-step" href="/projects"><span className="step-number">03</span><span><strong>Track project delivery</strong><small>Follow milestone updates and reviewer feedback.</small></span><b>→</b></Link></div></section>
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
