import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { EmptyState, PageHeading, Status } from "@/components/ui";
import { formatDate, isAssignedReviewer, isProjectClientRepresentative, isProjectStudent } from "@/lib/models";

export default function ProjectsPage() {
  const { state, ready } = useUdyamStore();
  const visibleProjects = state.profile?.role === "reviewer"
    ? state.projects.filter(project => isAssignedReviewer(project, state.profile))
    : state.profile?.role === "student"
      ? state.projects.filter(project => isProjectStudent(project, state.profile))
      : state.profile?.role === "partner"
        ? state.projects.filter(project => isProjectClientRepresentative(project, state.profile))
      : state.projects;
  const active = visibleProjects.filter(project => project.status !== "accepted");
  const completed = visibleProjects.filter(project => project.status === "accepted");

  return <>
    <PageHeading eyebrow={state.profile?.role === "reviewer" ? "REVIEW QUEUE" : "TEAM DELIVERY"} title={state.profile?.role === "reviewer" ? "Projects assigned for review." : "Projects, in progress."} detail={state.profile?.role === "reviewer" ? "Open a submission to inspect evidence and record a decision against the agreed criteria." : "Keep the brief, agreed criteria, check-ins, and reviewer feedback together."} />
    {!ready ? <div className="loading-surface">Loading your projects…</div> : visibleProjects.length === 0 ? state.profile?.role === "reviewer" ? <EmptyState title="No projects are assigned to you yet." detail={`Submitted handovers appear here when the reviewer name on a brief matches your account name (${state.profile.name}).`} /> : <EmptyState title="Your first project starts with a brief." detail="When a Client Representative accepts a learner request, the project and its acceptance criteria will be created here." href="/briefs" action="Find a brief" /> : <>
      {active.length > 0 && <><div className="section-heading"><div><h2>Under way</h2><p>Work that has not yet been accepted by its reviewer.</p></div></div><div className="list-stack">{active.map(project => {
        const done = project.acceptanceCriteria.filter(item => item.complete).length;
        const percent = project.acceptanceCriteria.length ? Math.round(done / project.acceptanceCriteria.length * 100) : 0;
        const milestonesDone = (project.milestones ?? []).filter(item => item.status === "completed").length;
        const milestonesTotal = (project.milestones ?? []).length;
        return <Link className="row-card project-list-row" href={`/projects/${project.id}`} key={project.id}><div className="row-main"><span className="row-icon">✳</span><div className="row-copy"><h2>{project.title}</h2><p>{project.partnerName} · {project.teamMembers.join(", ")} · {done} of {project.acceptanceCriteria.length} criteria · {milestonesDone}/{milestonesTotal} milestones</p></div></div><div className="project-row-middle"><div className="progress-line"><span style={{ width: `${percent}%` }} /></div><span className="tiny muted">{percent}% criteria complete</span></div><div className="row-actions"><Status tone={project.status === "ready_for_review" ? "amber" : "neutral"}>{project.status.replaceAll("_", " ")}</Status><span className="row-arrow">↗</span></div></Link>;
      })}</div></>}
      {completed.length > 0 && <><div className="section-heading completed-heading"><div><h2>Accepted work</h2><p>Reviewer accepted the agreed outcome.</p></div></div><div className="list-stack">{completed.map(project => <Link className="row-card" href={`/projects/${project.id}`} key={project.id}><div className="row-main"><span className="row-icon accepted-icon">✓</span><div className="row-copy"><h2>{project.title}</h2><p>{project.partnerName} · accepted {project.acceptedAt ? formatDate(project.acceptedAt) : ""}</p></div></div><Status tone="green">Accepted</Status></Link>)}</div></>}
    </>}
  </>;
}
