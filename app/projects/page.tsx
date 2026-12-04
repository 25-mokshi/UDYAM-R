import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { EmptyState, PageHeading, Status } from "@/components/ui";
import { formatDate } from "@/lib/models";

export default function ProjectsPage() {
  const { state, ready } = useUdyamStore();
  const active = state.projects.filter(project => project.status !== "accepted");
  const completed = state.projects.filter(project => project.status === "accepted");

  return <>
    <PageHeading eyebrow="TEAM DELIVERY" title="Projects, in progress." detail="Keep the brief, agreed criteria, check-ins, and reviewer feedback together." />
    {!ready ? <div className="loading-surface">Loading your projects…</div> : state.projects.length === 0 ? <EmptyState title="Your first project starts with a brief." detail="When a partner accepts a learner request, the project and its acceptance criteria will be created here." href="/briefs" action="Find a brief" /> : <>
      {active.length > 0 && <><div className="section-heading"><div><h2>Under way</h2><p>Work that has not yet been accepted by its reviewer.</p></div></div><div className="list-stack">{active.map(project => {
        const done = project.acceptanceCriteria.filter(item => item.complete).length;
        const percent = project.acceptanceCriteria.length ? Math.round(done / project.acceptanceCriteria.length * 100) : 0;
        return <Link className="row-card project-list-row" href={`/projects/${project.id}`} key={project.id}><div className="row-main"><span className="row-icon">✳</span><div className="row-copy"><h2>{project.title}</h2><p>{project.partnerName} · {project.teamMembers.join(", ")} · {done} of {project.acceptanceCriteria.length} criteria</p></div></div><div className="project-row-middle"><div className="progress-line"><span style={{ width: `${percent}%` }} /></div><span className="tiny muted">{percent}% criteria complete</span></div><div className="row-actions"><Status tone={project.status === "ready_for_review" ? "amber" : "neutral"}>{project.status.replaceAll("_", " ")}</Status><span className="row-arrow">↗</span></div></Link>;
      })}</div></>}
      {completed.length > 0 && <><div className="section-heading completed-heading"><div><h2>Accepted work</h2><p>Reviewer accepted the agreed outcome.</p></div></div><div className="list-stack">{completed.map(project => <Link className="row-card" href={`/projects/${project.id}`} key={project.id}><div className="row-main"><span className="row-icon accepted-icon">✓</span><div className="row-copy"><h2>{project.title}</h2><p>{project.partnerName} · accepted {project.acceptedAt ? formatDate(project.acceptedAt) : ""}</p></div></div><Status tone="green">Accepted</Status></Link>)}</div></>}
    </>}
  </>;
}
