import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { EmptyState, PageHeading, Status } from "@/components/ui";
import { formatDate } from "@/lib/models";

export default function PortfolioPage() {
  const { state, ready } = useUdyamStore();
  const profileEmail = state.profile?.email?.trim().toLowerCase();
  const accepted = state.projects.filter(project => project.status === "accepted"
    && project.deliverableUrl
    && (profileEmail ? project.portfolioIncludedFor?.includes(profileEmail) : project.learnerName === state.profile?.name));

  return <>
    <PageHeading eyebrow="WORK WITH ITS REVIEW CONTEXT" title="A portfolio built from delivery." detail="Only projects accepted by the named reviewer appear here. Each case study keeps the original ask and contribution in view." />
    {!ready ? <div className="loading-surface">Loading portfolio evidence…</div> : accepted.length === 0 ? <EmptyState title="No approved work added yet." detail="After a reviewer accepts a project, open it and choose “Add approved feedback to my portfolio” to publish its case study here." href="/projects" action="Go to projects" /> : <>
      <div className="portfolio-summary"><div><div className="eyebrow">REVIEWED OUTCOMES</div><strong>{accepted.length}</strong><p>Accepted by named reviewers</p></div><div className="portfolio-summary-copy">A reviewer acceptance records one deliverable against one brief. It is not a certificate of general skill or a guarantee of employment.</div></div>
      <div className="section-heading"><div><h2>Accepted case studies</h2><p>Open a project to see its criteria and reviewer notes.</p></div></div>
      <div className="grid-two">{accepted.map(project => <article className="outcome-card" key={project.id}><div className="outcome-art" aria-hidden="true"><div className="outcome-paper"><i/><i/><i/></div></div><div className="outcome-body"><Status tone="green">Accepted by reviewer</Status><h2>{project.title}</h2><p><strong>Client Representative:</strong> {project.partnerName}. <strong>Request:</strong> {project.briefContext} <strong>Handover:</strong> {project.deliverable} The named reviewer accepted {project.acceptanceCriteria.length} agreed criteria.</p>{project.feedback.filter(feedback => feedback.decision === "accepted").map(feedback => <blockquote className="portfolio-feedback" key={feedback.id}><p>{feedback.body}</p><cite>{feedback.reviewerName} · {formatDate(feedback.createdAt)}</cite></blockquote>)}<div className="outcome-footer"><span>{project.acceptedAt ? formatDate(project.acceptedAt) : "Accepted"}</span><a className="text-link" href={project.deliverableUrl} target="_blank" rel="noreferrer">View deliverable ↗</a></div><Link className="case-study-link" href={`/projects/${project.id}`}>Open case study and feedback →</Link></div></article>)}</div>
    </>}
  </>;
}
