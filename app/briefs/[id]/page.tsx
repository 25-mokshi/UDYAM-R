import { useParams } from "react-router-dom";
import { FormEvent, useState } from "react";
import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { FormError, PageHeading, Status } from "@/components/ui";
import { createId, createNotification, formatDate } from "@/lib/models";
import { applicationFormSchema } from "@/lib/validation";

export default function BriefDetailPage() {
  const params = useParams<{ id: string }>();
  const briefId = params.id ?? "";
  const { state, ready, update } = useUdyamStore();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState("");
  const [submittedApplicationId, setSubmittedApplicationId] = useState("");
  const brief = state.briefs.find(item => item.id === briefId);
  const priorApplication = state.applications.find(item => item.id === submittedApplicationId);
  const linkedProject = priorApplication?.projectId ? state.projects.find(item => item.id === priorApplication.projectId) : undefined;

  function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccess("");
    if (state.profile?.role !== "student") {
      setErrors({ form: "Only a student account can apply to this brief." });
      return;
    }
    if (!brief || brief.status !== "published") {
      setErrors({ form: "This brief is no longer available for applications." });
      return;
    }
    const form = new FormData(event.currentTarget);
    const result = applicationFormSchema.safeParse({
      learnerName: form.get("learnerName"),
      contribution: form.get("contribution"),
      consentToShare: form.get("consentToShare") === "on",
    });
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message])));
      return;
    }
    const existing = state.applications.find(item => item.briefId === briefId && item.learnerName.trim().toLocaleLowerCase() === result.data.learnerName.toLocaleLowerCase() && item.status !== "declined");
    if (existing) { setSubmittedApplicationId(existing.id); setErrors({}); return; }
    const application = { id: createId(), briefId, ...result.data, learnerEmail: state.profile?.email, status: "pending" as const, createdAt: new Date().toISOString() };
    update(current => ({
      ...current,
      applications: [...current.applications, application],
      notifications: [
        ...current.notifications,
        createNotification(
          "partner",
          brief.clientEmail,
          "A student applied to your brief",
          `${application.learnerName} applied for ${brief.title}.`,
          "/client-representative#applications",
        ),
        createNotification(
          "reviewer",
          brief.reviewerEmail,
          "A student application needs your decision",
          `${application.learnerName} applied for ${brief.title}. Review the application to assign the project.`,
          "/dashboard",
        ),
      ],
    }));
    setSubmittedApplicationId(application.id);
    setErrors({});
    setSuccess(`Your application has been recorded. ${brief.reviewerName} will review it and decide the project assignment.`);
  }

  if (!ready) return <div className="loading-surface">Loading this workspace…</div>;
  if (!brief || brief.status !== "published") return <div className="back-link"><Link className="text-link" href="/briefs">← Back to briefs</Link><div className="empty-state detail-empty"><span className="empty-mark">✳</span><h2>This brief isn’t available.</h2><p>It may be unpublished or closed.</p><Link className="button" href="/briefs">Browse open briefs</Link></div></div>;

  return <>
    <div className="back-link"><Link className="text-link" href="/briefs">← All briefs</Link></div>
    <PageHeading eyebrow={`${brief.partnerName.toUpperCase()} · CLIENT REPRESENTATIVE CONFIRMED`} title={brief.title} detail={brief.context} action={<Status tone="green">Open for applications</Status>} />
    <div className="brief-detail-grid">
      <div>
        <section className="detail-section"><h2>The requested outcome</h2><p>{brief.deliverable}</p></section>
        <section className="detail-section"><h2>What “done” means</h2><ul className="criteria-list">{brief.acceptanceCriteria.map((criterion, index) => <li key={`${index}-${criterion}`}>{criterion}</li>)}</ul></section>
        <section className="detail-section"><h2>Planned milestones</h2><p>The student will report progress against these milestones before the final handover.</p><ol className="milestone-plan-list">{(brief.milestones ?? []).map(milestone => <li key={milestone.id}><strong>{milestone.title}</strong><span>Target: {formatDate(milestone.dueDate)}</span></li>)}</ol></section>
        <section className="detail-section"><h2>Skills you can practise</h2><div className="tag-list">{brief.skills.map(skill => <span className="tag" key={skill}>{skill}</span>)}</div></section>
        <section className="detail-section"><h2>Reviewer commitment</h2><p>{brief.reviewerCommitment}</p><p className="reviewer-line"><strong>{brief.reviewerName}</strong><span>{brief.reviewerEmail} · Assigned reviewer</span></p></section>
      </div>
      <aside className="sticky-panel">
        <section className="detail-section"><div className="panel-heading"><h2>Before you apply</h2></div><dl className="meta-list"><div><dt>Client Representative</dt><dd>{brief.partnerName}</dd></div><div><dt>Time estimate</dt><dd>{brief.effortHours} hours</dd></div><div><dt>Agreed deadline</dt><dd>{formatDate(brief.deadline)}</dd></div><div><dt>Arrangement</dt><dd>{brief.commitment}</dd></div><div><dt>Review by</dt><dd>{brief.reviewerName}</dd></div></dl><hr className="rule" />
          {state.profile?.role !== "student" ? <div className="application-state"><p>Sign in with a student account to apply for this brief.</p></div> : priorApplication && priorApplication.status !== "declined" ? <div className="application-state"><Status tone={priorApplication.status === "accepted" ? "green" : "amber"}>{priorApplication.status.replaceAll("_", " ")}</Status><p>{priorApplication.status === "pending" ? "Your application is waiting for the named reviewer to decide." : "You’ve been added to the project."}</p>{linkedProject && <Link className="button button-small" href={`/projects/${linkedProject.id}`}>Open project <span>→</span></Link>}</div> : <form className="apply-form" onSubmit={submitApplication}>
            {priorApplication?.status === "declined" && <div className="form-banner">The earlier request was declined. You can send another request with an updated note.</div>}
            <div className="field"><label htmlFor="learnerName">Your name<span className="required">*</span></label><input id="learnerName" name="learnerName" autoComplete="name" placeholder="Name you use for project work" /><FormError>{errors.learnerName}</FormError></div>
            <div className="field"><label htmlFor="contribution">How would you approach this?</label><textarea id="contribution" name="contribution" placeholder="A few sentences about your interest and contribution…" /><FormError>{errors.contribution}</FormError></div>
            <label className="check-row"><input type="checkbox" name="consentToShare" /><span>I agree that my name and response can be shared with this Client Representative and the named reviewer for this brief.</span></label><FormError>{errors.consentToShare}</FormError>
            <FormError>{errors.form}</FormError>
            {success && <p className="form-success">{success}</p>}
            <button className="button full-button" type="submit">Request to join <span>→</span></button>
          </form>}
        </section>
      </aside>
    </div>
  </>;
}
