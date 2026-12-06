import { useParams } from "react-router-dom";
import { FormEvent, useState } from "react";
import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { FormError, PageHeading, Status } from "@/components/ui";
import { createId, createNotification, formatDate, isAssignedReviewer, isProjectStudent } from "@/lib/models";
import { checkInSchema, milestoneUpdateSchema, reviewSchema } from "@/lib/validation";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id ?? "";
  const { state, ready, update } = useUdyamStore();
  const [checkInErrors, setCheckInErrors] = useState<Record<string, string>>({});
  const [reviewErrors, setReviewErrors] = useState<Record<string, string>>({});
  const [deliverableError, setDeliverableError] = useState("");
  const [message, setMessage] = useState("");
  const project = state.projects.find(item => item.id === projectId);
  const allCriteriaComplete = !!project && project.acceptanceCriteria.length > 0 && project.acceptanceCriteria.every(item => item.complete);
  const projectMilestones = project?.milestones ?? [];
  const allMilestonesComplete = projectMilestones.length === 0 || projectMilestones.every(item => item.status === "completed");
  const assignedReviewer = project ? isAssignedReviewer(project, state.profile) : false;
  const assignedStudent = project ? isProjectStudent(project, state.profile) : false;

  function toggleCriterion(criterionId: string) {
    if (!assignedStudent || project?.status !== "in_progress") return;
    update(current => ({ ...current, projects: current.projects.map(item => item.id === projectId ? { ...item, acceptanceCriteria: item.acceptanceCriteria.map(criterion => criterion.id === criterionId ? { ...criterion, complete: !criterion.complete } : criterion) } : item) }));
  }

  function addCheckIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    const form = new FormData(event.currentTarget);
    const result = checkInSchema.safeParse({ author: form.get("author"), body: form.get("body") });
    if (!result.success) { setCheckInErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message]))); return; }
    const note = { id: createId(), ...result.data, createdAt: new Date().toISOString() };
    update(current => ({ ...current, projects: current.projects.map(item => item.id === projectId ? { ...item, checkIns: [...item.checkIns, note] } : item) }));
    event.currentTarget.reset(); setCheckInErrors({}); setMessage("Check-in added to the project.");
  }

  function updateMilestone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const profile = state.profile;
    if (!profile || !assignedStudent || project?.status !== "in_progress") return;
    const form = new FormData(event.currentTarget);
    const milestoneId = String(form.get("milestoneId") || "");
    const result = milestoneUpdateSchema.safeParse({ body: form.get("body"), status: form.get("status") });
    if (!result.success) {
      setMessage(result.error.issues[0]?.message ?? "Add a progress update.");
      return;
    }
    const timestamp = new Date().toISOString();
    const note = { id: createId(), author: profile.name, body: result.data.body, createdAt: timestamp };
    update(current => ({
      ...current,
      projects: current.projects.map(item => item.id === projectId ? {
        ...item,
        milestones: (item.milestones ?? []).map(milestone => milestone.id === milestoneId ? {
          ...milestone,
          status: result.data.status,
          updates: [...milestone.updates, note],
          updatedAt: timestamp,
          completedAt: result.data.status === "completed" ? timestamp : undefined,
        } : milestone),
      } : item),
      notifications: [
        ...current.notifications,
        createNotification(
          "partner",
          project.clientEmail,
          "Milestone progress updated",
          `${profile.name} updated “${project.title}”: ${note.body}`,
          `/projects/${projectId}`,
          projectId,
        ),
      ],
    }));
    event.currentTarget.reset();
    setMessage("Milestone update shared with the Client Representative.");
  }

  function submitDeliverable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setDeliverableError(""); setMessage("");
    if (!assignedStudent || project?.status !== "in_progress") {
      setDeliverableError("Only a student can submit a handover while the project is in progress."); return;
    }
    const form = new FormData(event.currentTarget);
    const value = String(form.get("deliverableUrl") || "").trim();
    try { const parsed = new URL(value); if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error(); }
    catch { setDeliverableError("Enter a working http or https link to the team’s actual handover."); return; }
    if (!allCriteriaComplete) { setDeliverableError("Mark each agreed criterion complete before requesting review."); return; }
    if (!allMilestonesComplete) { setDeliverableError("Complete each agreed milestone before requesting review."); return; }
    update(current => ({
      ...current,
      projects: current.projects.map(item => item.id === projectId ? { ...item, deliverableUrl: value, status: "ready_for_review" } : item),
      notifications: [
        ...current.notifications,
        createNotification("reviewer", project.reviewerEmail, "A project is ready for your review", `${project.title} was submitted by ${project.learnerName}.`, `/projects/${projectId}`, projectId),
        createNotification("partner", project.clientEmail, "Project sent for reviewer feedback", `${project.title} has been handed over to ${project.reviewerName}.`, `/projects/${projectId}`, projectId),
      ],
    }));
    setMessage("The handover is ready for reviewer feedback.");
  }

  function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setReviewErrors({}); setMessage("");
    if (!assignedReviewer || project?.status !== "ready_for_review") {
      setReviewErrors({ reviewerName: "Only the assigned reviewer can review a submitted handover." }); return;
    }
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
    const studentEmails = [...new Set([...(project.teamEmails ?? []), ...(project.learnerEmail ? [project.learnerEmail] : [])])];
    update(current => ({
      ...current,
      projects: current.projects.map(item => item.id === projectId ? {
        ...item,
        feedback: [...item.feedback, feedback],
        status: accepted ? "accepted" : "in_progress",
        acceptedAt: accepted ? new Date().toISOString() : undefined,
        portfolioIncludedFor: accepted ? [] : item.portfolioIncludedFor,
      } : item),
      notifications: [
        ...current.notifications,
        ...studentEmails.map(email => createNotification(
          "student",
          email,
          accepted ? "Your project was accepted" : "Reviewer feedback is ready",
          `${project.title}: ${feedback.body}`,
          `/projects/${projectId}`,
          projectId,
        )),
        createNotification(
          "partner",
          project.clientEmail,
          accepted ? "Project approved by the reviewer" : "Reviewer requested project changes",
          `${project.title}: ${feedback.body}`,
          `/projects/${projectId}`,
          projectId,
        ),
      ],
    }));
    setMessage(accepted ? "Reviewer acceptance saved. This project can now appear in the portfolio." : "Feedback saved and the project returned to the team for changes.");
  }

  function togglePortfolio() {
    const profile = state.profile;
    if (!profile || !project || !isProjectStudent(project, profile) || project.status !== "accepted") return;
    const email = profile.email?.trim().toLowerCase();
    const currentInclusion = project.portfolioIncludedFor ?? [];
    const included = email ? currentInclusion.includes(email) : project.learnerName === profile.name;
    update(current => ({
      ...current,
      projects: current.projects.map(item => item.id === projectId ? {
        ...item,
        portfolioIncludedFor: email
          ? included ? currentInclusion.filter(itemEmail => itemEmail !== email) : [...currentInclusion, email]
          : currentInclusion,
      } : item),
    }));
  }

  if (!ready) return <div className="loading-surface">Loading this project…</div>;
  if (!project) return <div className="back-link"><Link className="text-link" href="/projects">← All projects</Link><div className="empty-state detail-empty"><span className="empty-mark">✳</span><h2>Project not found.</h2><p>It may have been closed or is unavailable.</p><Link className="button" href="/projects">Back to projects</Link></div></div>;

  const canSubmitHandover = assignedStudent && project.status === "in_progress";
  const reviewerName = state.profile?.role === "reviewer" ? state.profile.name : "";
  const canReview = reviewerName !== "" && assignedReviewer;
  const percent = project.acceptanceCriteria.length ? Math.round(project.acceptanceCriteria.filter(item => item.complete).length / project.acceptanceCriteria.length * 100) : 0;
  return <>
    <div className="back-link"><Link className="text-link" href="/projects">← All projects</Link></div>
    <PageHeading eyebrow={`${project.partnerName.toUpperCase()} · PROJECT WORKSPACE`} title={project.title} detail={`Reviewer: ${project.reviewerName} · ${project.reviewerCommitment}`} action={<Status tone={project.status === "accepted" ? "green" : project.status === "ready_for_review" ? "amber" : "neutral"}>{project.status.replaceAll("_", " ")}</Status>} />
    {message && <p className="form-success form-message">{message}</p>}
    <div className="project-detail-columns">
      <div>
        <section className="detail-section"><h2>The Client Representative’s request</h2><p>{project.briefContext}</p><div className="handover-block"><strong>Agreed handover</strong><span>{project.deliverable}</span></div></section>
        <section className="detail-section"><div className="panel-heading"><div><h2>Assigned team</h2><p>Learners accepted for this Client Representative brief.</p></div><span className="member-count">{project.teamMembers.length}</span></div><div className="team-list">{project.teamMembers.map((member, index) => <span className="team-member" key={`${member}-${index}`}><i>{member.trim().slice(0, 1).toUpperCase()}</i>{member}</span>)}</div></section>
        <section className="detail-section"><div className="panel-heading"><div><h2>Acceptance criteria</h2><p>{project.acceptanceCriteria.filter(item => item.complete).length} of {project.acceptanceCriteria.length} complete</p></div><strong className="criteria-percent">{percent}%</strong></div><div className="progress-line progress-large"><span style={{ width: `${percent}%` }} /></div><div className="criteria-checks">{project.acceptanceCriteria.map(criterion => <label className={`check-item ${criterion.complete ? "checked" : ""}`} key={criterion.id}><input type="checkbox" checked={criterion.complete} disabled={!canSubmitHandover} onChange={() => toggleCriterion(criterion.id)} /><span>{criterion.label}</span></label>)}</div></section>
        <section className="detail-section"><div className="panel-heading"><div><h2>Project milestones</h2><p>Student progress is shared with the Client Representative as it is recorded.</p></div><span className="member-count">{projectMilestones.filter(item => item.status === "completed").length}/{projectMilestones.length}</span></div>
          {projectMilestones.length ? <div className="milestone-list">{projectMilestones.map(milestone => <article className="milestone-card" key={milestone.id}>
            <div className="milestone-heading"><div><h3>{milestone.title}</h3><span>Target {formatDate(milestone.dueDate)}</span></div><Status tone={milestone.status === "completed" ? "green" : milestone.status === "in_progress" ? "amber" : "neutral"}>{milestone.status.replaceAll("_", " ")}</Status></div>
            {milestone.updates.map(note => <div className="milestone-update" key={note.id}><p>{note.body}</p><small>{note.author} · {formatDate(note.createdAt)}</small></div>)}
            {assignedStudent && project.status === "in_progress" && <form className="milestone-update-form" onSubmit={updateMilestone}>
              <input type="hidden" name="milestoneId" value={milestone.id} />
              <div className="field"><label htmlFor={`milestone-status-${milestone.id}`}>Progress status</label><select id={`milestone-status-${milestone.id}`} name="status" defaultValue={milestone.status}><option value="pending">Not started</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></div>
              <div className="field"><label htmlFor={`milestone-update-${milestone.id}`}>Update for the Client Representative</label><textarea id={`milestone-update-${milestone.id}`} name="body" minLength={5} required placeholder="What changed, and what happens next?" /></div>
              <button className="button button-light button-small" type="submit">Share milestone update</button>
            </form>}
          </article>)}</div> : <p className="quiet-empty">No milestones were recorded for this project.</p>}
        </section>
        <section className="detail-section"><div className="panel-heading"><div><h2>Milestone check-ins</h2><p>Capture progress, blockers, and next steps between milestones.</p></div></div>
          {project.checkIns.length ? project.checkIns.slice().reverse().map(note => <div className="note-card" key={note.id}><p>{note.body}</p><small>{note.author} · {formatDate(note.createdAt)}</small></div>) : <p className="quiet-empty">No check-ins have been recorded yet.</p>}
          <form className="checkin-form" onSubmit={addCheckIn}><div className="form-grid"><div className="field"><label htmlFor="checkin-author">Your name</label><input id="checkin-author" name="author" placeholder="Name" /><FormError>{checkInErrors.author}</FormError></div><div className="field full"><label htmlFor="checkin-body">What moved forward? What needs attention?</label><textarea id="checkin-body" name="body" placeholder="A short note the team can act on…" /><FormError>{checkInErrors.body}</FormError></div></div><div className="form-actions"><button className="button button-light button-small" type="submit">Save private check-in</button></div></form>
        </section>
        <section className="detail-section"><div className="panel-heading"><div><h2>Reviewer feedback and suggestions</h2><p>Specific comments help the team improve the handover.</p></div></div>
          {project.feedback.length ? project.feedback.slice().reverse().map(feedback => <div className="feedback-entry" key={feedback.id}><Status tone={feedback.decision === "accepted" ? "green" : "amber"}>{feedback.decision === "accepted" ? "Accepted" : "Changes requested"}</Status><p>{feedback.body}</p><small>{feedback.reviewerName} · {formatDate(feedback.createdAt)}</small></div>) : <p className="quiet-empty">No reviewer feedback yet.</p>}
        </section>
      </div>
      <aside>
        {canSubmitHandover && <section className="detail-section"><h2>Submit the handover</h2><p className="detail-copy">Share the actual deliverable link when the agreed criteria and milestones are met. It will go directly to {project.reviewerName} ({project.reviewerEmail}).</p><form onSubmit={submitDeliverable}><div className="field"><label htmlFor="deliverableUrl">Deliverable URL</label><input id="deliverableUrl" name="deliverableUrl" type="url" placeholder="https://…" /><FormError>{deliverableError}</FormError></div><div className="form-actions"><button className="button button-small" type="submit" disabled={!allCriteriaComplete || !allMilestonesComplete}>Submit to assigned reviewer <span>→</span></button></div></form></section>}
        {state.profile?.role === "student" && project.status === "ready_for_review" && <section className="detail-section"><h2>Handover submitted</h2><p className="detail-copy">Your reviewer, {project.reviewerName}, is reviewing this work. You’ll see their decision and suggestions here.</p><a className="deliverable-link" href={project.deliverableUrl} target="_blank" rel="noreferrer">Open your submitted handover ↗</a></section>}
        {canReview && project.status === "ready_for_review" && <section className="detail-section"><h2>Review the handover</h2><p className="detail-copy">Open the student’s submitted URL, compare it with the agreed criteria, then accept it or request changes. This assignment is routed to {project.reviewerEmail}.</p><a className="deliverable-link" href={project.deliverableUrl} target="_blank" rel="noreferrer">Open the submitted handover ↗</a><form className="review-form" onSubmit={submitReview}><div className="field"><label htmlFor="reviewerName">Reviewer name</label><input id="reviewerName" name="reviewerName" defaultValue={reviewerName} readOnly /><FormError>{reviewErrors.reviewerName}</FormError></div><div className="field"><label htmlFor="review-body">Feedback and suggestions</label><textarea id="review-body" name="body" minLength={15} required placeholder="What met the criteria? If declining, what should the student change?" /><FormError>{reviewErrors.body}</FormError></div><fieldset className="role-choice"><legend>Review decision</legend><label className="role-option"><input type="radio" name="decision" value="accepted" /><span className="role-symbol">✓</span><span><strong>Accept the completed work</strong><small>Record that the agreed criteria are met.</small></span></label><label className="role-option"><input type="radio" name="decision" value="changes_requested" defaultChecked /><span className="role-symbol partner-symbol">↻</span><span><strong>Request changes</strong><small>Send suggestions back to the student for another submission.</small></span></label><FormError>{reviewErrors.decision}</FormError></fieldset><div className="form-actions"><button className="button button-small" type="submit">Submit review</button></div></form></section>}
        {project.status === "accepted" && <section className="acceptance-panel"><span className="acceptance-seal">✓</span><div className="eyebrow">REVIEWER ACCEPTED</div><h2>Work accepted.</h2><p>The named reviewer accepted this deliverable against the agreed criteria on {project.acceptedAt ? formatDate(project.acceptedAt) : "the recorded review date"}.</p>{assignedStudent && <button className="button button-small" type="button" onClick={togglePortfolio}>{project.portfolioIncludedFor?.includes(state.profile?.email?.trim().toLowerCase() ?? "") ? "Remove from my portfolio" : "Add approved feedback to my portfolio"}</button>}<Link className="text-link" href="/portfolio">See portfolio evidence →</Link></section>}
      </aside>
    </div>
  </>;
}
