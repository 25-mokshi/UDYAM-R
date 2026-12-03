"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { useUdyamStore } from "@/components/store-provider";
import { FormError, LocalNotice, PageHeading, Status } from "@/components/ui";
import { createId, formatDate } from "@/lib/models";
import { checkInSchema, reviewSchema } from "@/lib/validation";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const { state, ready, update } = useUdyamStore();
  const [checkInErrors, setCheckInErrors] = useState<Record<string, string>>({});
  const [reviewErrors, setReviewErrors] = useState<Record<string, string>>({});
  const [deliverableError, setDeliverableError] = useState("");
  const [message, setMessage] = useState("");
  const project = state.projects.find(item => item.id === projectId);
  const allCriteriaComplete = !!project && project.acceptanceCriteria.length > 0 && project.acceptanceCriteria.every(item => item.complete);

  function toggleCriterion(criterionId: string) {
    update(current => ({ ...current, projects: current.projects.map(item => item.id === projectId ? { ...item, acceptanceCriteria: item.acceptanceCriteria.map(criterion => criterion.id === criterionId ? { ...criterion, complete: !criterion.complete } : criterion) } : item) }));
  }

  function addCheckIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    const form = new FormData(event.currentTarget);
    const result = checkInSchema.safeParse({ author: form.get("author"), body: form.get("body") });
    if (!result.success) { setCheckInErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message]))); return; }
    const note = { id: createId(), ...result.data, createdAt: new Date().toISOString() };
    update(current => ({ ...current, projects: current.projects.map(item => item.id === projectId ? { ...item, checkIns: [...item.checkIns, note] } : item) }));
    event.currentTarget.reset(); setCheckInErrors({}); setMessage("Check-in saved in this browser.");
  }

  function submitDeliverable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setDeliverableError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    const value = String(form.get("deliverableUrl") || "").trim();
    try { const parsed = new URL(value); if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error(); }
    catch { setDeliverableError("Enter a working http or https link to the team’s actual handover."); return; }
    if (!allCriteriaComplete) { setDeliverableError("Mark each agreed criterion complete before requesting review."); return; }
    update(current => ({ ...current, projects: current.projects.map(item => item.id === projectId ? { ...item, deliverableUrl: value, status: "ready_for_review" } : item) }));
    setMessage("The handover is marked ready for reviewer feedback in this workspace.");
  }

  function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setReviewErrors({}); setMessage("");
    const form = new FormData(event.currentTarget);
    const result = reviewSchema.safeParse({ reviewerName: form.get("reviewerName"), body: form.get("body"), decision: form.get("decision") });
    if (!result.success) { setReviewErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message]))); return; }
    if (result.data.reviewerName.toLocaleLowerCase() !== project?.reviewerName.toLocaleLowerCase()) {
      setReviewErrors({ reviewerName: `This brief names ${project?.reviewerName} as reviewer.` }); return;
    }
    if (result.data.decision === "accepted" && !allCriteriaComplete) {
      setReviewErrors({ decision: "Acceptance is available after every agreed criterion is complete." }); return;
    }
    const feedback = { id: createId(), ...result.data, createdAt: new Date().toISOString() };
    const accepted = result.data.decision === "accepted";
    update(current => ({ ...current, projects: current.projects.map(item => item.id === projectId ? { ...item, feedback: [...item.feedback, feedback], status: accepted ? "accepted" : "in_progress", acceptedAt: accepted ? new Date().toISOString() : undefined } : item) }));
    setMessage(accepted ? "Reviewer acceptance saved. This project can now appear in the portfolio." : "Feedback saved and the project returned to the team for changes.");
  }

  if (!ready) return <div className="loading-surface">Loading this project…</div>;
  if (!project) return <div className="back-link"><Link className="text-link" href="/projects">← All projects</Link><div className="empty-state detail-empty"><span className="empty-mark">✳</span><h2>Project not found.</h2><p>Projects are stored in the browser where the learner request was reviewed.</p><Link className="button" href="/projects">Back to projects</Link></div></div>;

  const percent = project.acceptanceCriteria.length ? Math.round(project.acceptanceCriteria.filter(item => item.complete).length / project.acceptanceCriteria.length * 100) : 0;
  return <>
    <div className="back-link"><Link className="text-link" href="/projects">← All projects</Link></div>
    <PageHeading eyebrow={`${project.partnerName.toUpperCase()} · PROJECT WORKSPACE`} title={project.title} detail={`Reviewer: ${project.reviewerName} · ${project.reviewerCommitment}`} action={<Status tone={project.status === "accepted" ? "green" : project.status === "ready_for_review" ? "amber" : "neutral"}>{project.status.replaceAll("_", " ")}</Status>} />
    {message && <p className="form-success form-message">{message}</p>}
    <div className="project-detail-columns">
      <div>
        <section className="detail-section"><h2>The partner’s request</h2><p>{project.briefContext}</p><div className="handover-block"><strong>Agreed handover</strong><span>{project.deliverable}</span></div></section>
        <section className="detail-section"><div className="panel-heading"><div><h2>Assigned team</h2><p>Learners accepted for this partner brief.</p></div><span className="member-count">{project.teamMembers.length}</span></div><div className="team-list">{project.teamMembers.map((member, index) => <span className="team-member" key={`${member}-${index}`}><i>{member.trim().slice(0, 1).toUpperCase()}</i>{member}</span>)}</div></section>
        <section className="detail-section"><div className="panel-heading"><div><h2>Acceptance criteria</h2><p>{project.acceptanceCriteria.filter(item => item.complete).length} of {project.acceptanceCriteria.length} complete</p></div><strong className="criteria-percent">{percent}%</strong></div><div className="progress-line progress-large"><span style={{ width: `${percent}%` }} /></div><div className="criteria-checks">{project.acceptanceCriteria.map(criterion => <label className={`check-item ${criterion.complete ? "checked" : ""}`} key={criterion.id}><input type="checkbox" checked={criterion.complete} disabled={project.status === "accepted"} onChange={() => toggleCriterion(criterion.id)} /><span>{criterion.label}</span></label>)}</div></section>
        <section className="detail-section"><div className="panel-heading"><div><h2>Milestone check-ins</h2><p>Private notes saved in this browser workspace.</p></div></div>
          {project.checkIns.length ? project.checkIns.slice().reverse().map(note => <div className="note-card" key={note.id}><p>{note.body}</p><small>{note.author} · {formatDate(note.createdAt)}</small></div>) : <p className="quiet-empty">No check-ins have been recorded yet.</p>}
          <form className="checkin-form" onSubmit={addCheckIn}><div className="form-grid"><div className="field"><label htmlFor="checkin-author">Your name</label><input id="checkin-author" name="author" placeholder="Name" /><FormError>{checkInErrors.author}</FormError></div><div className="field full"><label htmlFor="checkin-body">What moved forward? What needs attention?</label><textarea id="checkin-body" name="body" placeholder="A short note the team can act on…" /><FormError>{checkInErrors.body}</FormError></div></div><div className="form-actions"><button className="button button-light button-small" type="submit">Save private check-in</button></div></form>
        </section>
        <section className="detail-section"><div className="panel-heading"><div><h2>Reviewer feedback</h2><p>Specific comments help the team improve the handover.</p></div></div>
          {project.feedback.length ? project.feedback.slice().reverse().map(feedback => <div className="feedback-entry" key={feedback.id}><Status tone={feedback.decision === "accepted" ? "green" : "amber"}>{feedback.decision === "accepted" ? "Accepted" : "Changes requested"}</Status><p>{feedback.body}</p><small>{feedback.reviewerName} · {formatDate(feedback.createdAt)}</small></div>) : <p className="quiet-empty">No reviewer feedback yet.</p>}
        </section>
      </div>
      <aside>
        {project.status === "in_progress" && <section className="detail-section"><h2>Submit the handover</h2><p className="detail-copy">Share the actual deliverable link when the agreed criteria are met. It will be shown to the named reviewer in this browser.</p><form onSubmit={submitDeliverable}><div className="field"><label htmlFor="deliverableUrl">Deliverable URL</label><input id="deliverableUrl" name="deliverableUrl" type="url" placeholder="https://…" /><FormError>{deliverableError}</FormError></div><div className="form-actions"><button className="button button-small" type="submit" disabled={!allCriteriaComplete}>Request review <span>→</span></button></div></form></section>}
        {project.status === "ready_for_review" && <section className="detail-section"><h2>Review the handover</h2><p className="detail-copy">Acceptance is recorded only after the named reviewer leaves feedback and agrees the criteria are met.</p><a className="deliverable-link" href={project.deliverableUrl} target="_blank" rel="noreferrer">Open the submitted handover ↗</a><form className="review-form" onSubmit={submitReview}><div className="field"><label htmlFor="reviewerName">Reviewer name</label><input id="reviewerName" name="reviewerName" placeholder={project.reviewerName} /><FormError>{reviewErrors.reviewerName}</FormError></div><div className="field"><label htmlFor="review-body">Feedback against the brief</label><textarea id="review-body" name="body" placeholder="What met the criteria? What should change?" /><FormError>{reviewErrors.body}</FormError></div><div className="field"><label htmlFor="decision">Review decision</label><select id="decision" name="decision" defaultValue="changes_requested"><option value="changes_requested">Request changes</option><option value="accepted">Accept the agreed outcome</option></select><FormError>{reviewErrors.decision}</FormError></div><div className="form-actions"><button className="button button-small" type="submit">Save review</button></div></form></section>}
        {project.status === "accepted" && <section className="acceptance-panel"><span className="acceptance-seal">✓</span><div className="eyebrow">REVIEWER ACCEPTED</div><h2>Work accepted.</h2><p>The named reviewer accepted this deliverable against the agreed criteria on {project.acceptedAt ? formatDate(project.acceptedAt) : "the recorded review date"}.</p><Link className="text-link" href="/portfolio">See portfolio evidence →</Link></section>}
        <LocalNotice>Only the agreed reviewer name can record a review. This local frontend has no sign-in or identity verification.</LocalNotice>
      </aside>
    </div>
  </>;
}
