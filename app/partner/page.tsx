import { Link } from "@/components/router-link";
import { FormEvent, useState } from "react";
import { useUdyamStore } from "@/components/store-provider";
import { EmptyState, FormError, PageHeading, Status } from "@/components/ui";
import { createId, createNotification, type Brief } from "@/lib/models";
import { briefFormSchema, opportunitySchema } from "@/lib/validation";

function errorMap(error: { issues: { path: PropertyKey[]; message: string }[] }) {
  return Object.fromEntries(error.issues.map(issue => [String(issue.path[0]), issue.message]));
}

export default function PartnerDeskPage() {
  const { state, ready, update } = useUdyamStore();
  const [briefErrors, setBriefErrors] = useState<Record<string, string>>({});
  const [briefMessage, setBriefMessage] = useState("");
  const [opportunityErrors, setOpportunityErrors] = useState<Record<string, string>>({});
  const [opportunityMessage, setOpportunityMessage] = useState("");

  function createBrief(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBriefMessage("");
    const form = new FormData(event.currentTarget);
    const result = briefFormSchema.safeParse({
      title: form.get("title"), partnerName: form.get("partnerName"), context: form.get("context"), deliverable: form.get("deliverable"),
      skills: form.get("skills"), commitment: form.get("commitment"), effortHours: form.get("effortHours"), deadline: form.get("deadline"),
      reviewerName: form.get("reviewerName"), reviewerCommitment: form.get("reviewerCommitment"), criteria: form.get("criteria"),
      reviewerEmail: form.get("reviewerEmail"), milestones: form.get("milestones"),
    });
    if (!result.success) { setBriefErrors(errorMap(result.error)); return; }
    const mode = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    const clientConfirmed = form.get("clientConfirmed") === "on";
    if (mode === "publish" && !clientConfirmed) { setBriefErrors({ clientConfirmed: "Confirm the real request and reviewer commitment before publishing." }); return; }
    const brief: Brief = {
      id: createId(), title: result.data.title, partnerName: result.data.partnerName, context: result.data.context,
      deliverable: result.data.deliverable, skills: result.data.skills.split(",").map(item => item.trim()).filter(Boolean),
      commitment: result.data.commitment, effortHours: result.data.effortHours, deadline: new Date(`${result.data.deadline}T12:00:00`).toISOString(),
      reviewerName: result.data.reviewerName, reviewerCommitment: result.data.reviewerCommitment,
      reviewerEmail: result.data.reviewerEmail, clientEmail: state.profile?.email,
      acceptanceCriteria: result.data.criteria.split("\n").map(item => item.trim()).filter(Boolean), clientConfirmed,
      milestones: result.data.milestones.split("\n").map(item => item.trim()).filter(Boolean).map((title, index) => ({
        id: `${createId()}-${index}`,
        title,
        dueDate: new Date(`${result.data.deadline}T12:00:00`).toISOString(),
      })),
      status: mode === "publish" ? "published" : "draft", createdAt: new Date().toISOString(),
    };
    update(current => ({
      ...current,
      briefs: [brief, ...current.briefs],
      notifications: brief.status === "published" ? [
        ...current.notifications,
        createNotification("student", undefined, "A new project brief is open", `${brief.title} is ready for applications.`, "/briefs"),
      ] : current.notifications,
    }));
    event.currentTarget.reset(); setBriefErrors({});
    setBriefMessage(brief.status === "published" ? "Brief published. Learners can now apply." : "Draft saved. Confirm the Client Representative request and reviewer before publishing.");
  }

  function publishBrief(id: string) {
    const brief = state.briefs.find(item => item.id === id);
    if (!brief) return;
    if (!brief.clientConfirmed && !window.confirm("Confirm that the Client Representative requested this work and the named reviewer agreed to review it?")) return;
    update(current => ({
      ...current,
      briefs: current.briefs.map(item => item.id === id ? { ...item, clientConfirmed: true, status: "published" } : item),
      notifications: [
        ...current.notifications,
        createNotification("student", undefined, "A new project brief is open", `${brief.title} is ready for applications.`, "/briefs"),
      ],
    }));
  }

  function closeBrief(id: string) {
    update(current => ({ ...current, briefs: current.briefs.map(item => item.id === id ? { ...item, status: "closed" } : item) }));
  }

  function publishOpportunity(id: string) {
    const item = state.opportunities.find(opportunity => opportunity.id === id);
    if (!item) return;
    if (!item.confirmedByPartner && !window.confirm("Confirm that this opportunity and its follow-up route were checked with the Client Representative?")) return;
    update(current => ({ ...current, opportunities: current.opportunities.map(opportunity => opportunity.id === id ? { ...opportunity, confirmedByPartner: true, status: "published", checkedAt: new Date().toISOString() } : opportunity) }));
  }

  function addOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setOpportunityMessage("");
    const form = new FormData(event.currentTarget);
    const result = opportunitySchema.safeParse({
      title: form.get("title"), partnerName: form.get("partnerName"), details: form.get("details"), route: form.get("route"),
      checkedBy: form.get("checkedBy"), confirmedByPartner: form.get("confirmedByPartner") === "on",
    });
    if (!result.success) { setOpportunityErrors(errorMap(result.error)); return; }
    const mode = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    if (mode === "publish" && !result.data.confirmedByPartner) {
      setOpportunityErrors({ confirmedByPartner: "Confirm this listing with the Client Representative before publishing." }); return;
    }
    const opportunity = {
      id: createId(), ...result.data, checkedAt: new Date().toISOString(),
      status: mode === "publish" ? "published" as const : "draft" as const,
    };
    update(current => ({ ...current, opportunities: [opportunity, ...current.opportunities] }));
    event.currentTarget.reset(); setOpportunityErrors({});
    setOpportunityMessage(opportunity.status === "published" ? "Confirmed listing published." : "Listing saved as a draft. Confirm with the Client Representative before publishing.");
  }

  if (!ready) return <div className="loading-surface">Loading this workspace…</div>;
  const activeBriefs = state.briefs.filter(brief => brief.status !== "closed" && (!brief.clientEmail || brief.clientEmail.trim().toLowerCase() === state.profile?.email?.trim().toLowerCase()));
  const pendingApplications = state.applications.filter(application => {
    const brief = state.briefs.find(item => item.id === application.briefId);
    return application.status === "pending" && brief && (!brief.clientEmail || brief.clientEmail.trim().toLowerCase() === state.profile?.email?.trim().toLowerCase());
  });
  const opportunities = state.opportunities;

  return <>
    <div className="partner-page">
    <PageHeading eyebrow="CLIENT REPRESENTATIVE AND COHORT COORDINATION" title="Client Representative desk." detail="Create a brief with its milestone plan and assigned reviewer, then follow applications and delivery." action={<Status>Client Representative workspace</Status>} />
    <div className="partner-workflow"><span>01 · Confirm the request</span><i>→</i><span>02 · Agree on completion</span><i>→</i><span>03 · Review and hand over</span></div>
    <div className="partner-layout">
      <div className="partner-main-column">
        <section className="form-card">
          <div className="panel-heading"><div><h2>Create a Client Representative brief</h2><p>Use details supplied by the client. Don’t add a brief until the request is real.</p></div><span className="step-number">01</span></div>
          {briefMessage && <p className="form-success form-message">{briefMessage}</p>}
          <form onSubmit={createBrief}>
            <div className="form-grid">
              <div className="field full"><label htmlFor="title">Brief title<span className="required">*</span></label><input id="title" name="title" placeholder="A clear outcome, in a few words" /><FormError>{briefErrors.title}</FormError></div>
              <div className="field"><label htmlFor="partnerName">Client Representative organization<span className="required">*</span></label><input id="partnerName" name="partnerName" placeholder="Name confirmed by the Client Representative" /><FormError>{briefErrors.partnerName}</FormError></div>
              <div className="field"><label htmlFor="reviewerName">Named reviewer<span className="required">*</span></label><input id="reviewerName" name="reviewerName" placeholder="Person who will review the work" /><FormError>{briefErrors.reviewerName}</FormError></div>
              <div className="field"><label htmlFor="reviewerEmail">Reviewer email<span className="required">*</span></label><input id="reviewerEmail" name="reviewerEmail" type="email" placeholder="reviewer@example.com" /><FormError>{briefErrors.reviewerEmail}</FormError></div>
              <div className="field full"><label htmlFor="context">What is the Client Representative asking for?<span className="required">*</span></label><textarea id="context" name="context" placeholder="Use the Client Representative’s own context and explain who the work is for." /><FormError>{briefErrors.context}</FormError></div>
              <div className="field full"><label htmlFor="deliverable">What will the team hand over?<span className="required">*</span></label><textarea id="deliverable" name="deliverable" placeholder="Name the product, service, or bounded outcome." /><FormError>{briefErrors.deliverable}</FormError></div>
              <div className="field full"><label htmlFor="criteria">Acceptance criteria<span className="required">*</span></label><textarea id="criteria" name="criteria" placeholder={"One observable criterion per line\nExample: A first-time visitor can find the opening hours without assistance."} /><span className="field-help">Keep criteria specific enough for the client and team to agree whether each one is met.</span><FormError>{briefErrors.criteria}</FormError></div>
              <div className="field full"><label htmlFor="milestones">Project milestones<span className="required">*</span></label><textarea id="milestones" name="milestones" placeholder={"One milestone per line\nExample: Confirm the project scope\nPrepare the first draft\nDeliver the final handover"} /><span className="field-help">Set the sequence the student should report on. Milestones use the agreed delivery date as their target date.</span><FormError>{briefErrors.milestones}</FormError></div>
              <div className="field"><label htmlFor="skills">Skills or disciplines<span className="required">*</span></label><input id="skills" name="skills" placeholder="e.g. service design, web accessibility" /><FormError>{briefErrors.skills}</FormError></div>
              <div className="field"><label htmlFor="commitment">Compensation arrangement</label><select id="commitment" name="commitment" defaultValue="volunteer"><option value="paid">Paid</option><option value="stipend">Stipend</option><option value="volunteer">Volunteer / unpaid</option></select></div>
              <div className="field"><label htmlFor="effortHours">Estimated learner hours<span className="required">*</span></label><input id="effortHours" name="effortHours" type="number" min="1" max="300" defaultValue="12" /><FormError>{briefErrors.effortHours}</FormError></div>
              <div className="field"><label htmlFor="deadline">Agreed delivery date<span className="required">*</span></label><input id="deadline" name="deadline" type="date" /><FormError>{briefErrors.deadline}</FormError></div>
              <div className="field full"><label htmlFor="reviewerCommitment">When and how will the reviewer respond?<span className="required">*</span></label><textarea id="reviewerCommitment" name="reviewerCommitment" placeholder="For example: a 20-minute mid-point call and written review against the criteria within five working days of handover." /><FormError>{briefErrors.reviewerCommitment}</FormError></div>
              <div className="field full"><label className="check-row"><input type="checkbox" name="clientConfirmed" /><span>I have confirmed this real request with the Client Representative and the named reviewer has agreed to the review commitment.</span></label><FormError>{briefErrors.clientConfirmed}</FormError></div>
            </div>
            <div className="form-actions"><button className="button button-light" type="submit" name="mode" value="draft">Save draft</button><button className="button" type="submit" name="mode" value="publish">Publish confirmed brief <span>→</span></button></div>
          </form>
        </section>

        <section className="panel partner-section"><div className="panel-heading"><div><h2>Briefs in this workspace</h2><p>Drafts remain unpublished until you’re ready to share them.</p></div><span className="subtle">{activeBriefs.length} total</span></div>
          {activeBriefs.length ? <div className="draft-list">{activeBriefs.map(brief => <div className="draft-row" key={brief.id}><div><h3>{brief.title}</h3><p>{brief.partnerName} · {brief.status === "published" ? "Published for learners" : "Draft · unpublished"}</p></div><div className="row-actions">{brief.status === "draft" ? <button className="button button-small" onClick={() => publishBrief(brief.id)}>{brief.clientConfirmed ? "Publish" : "Confirm & publish"}</button> : <button className="button button-light button-small" onClick={() => closeBrief(brief.id)}>Close brief</button>}<Status tone={brief.status === "published" ? "green" : "amber"}>{brief.status}</Status></div></div>)}</div> : <p className="quiet-empty">No briefs yet.</p>}
        </section>

        <section id="applications" className="panel partner-section" style={{ scrollMarginTop: "24px" }}><div className="panel-heading"><div><h2>Applications awaiting reviewer decision</h2><p>The named reviewer checks applications and assigns selected students to projects.</p></div><span className="subtle">{pendingApplications.length} pending</span></div>
          {pendingApplications.length ? <div>{pendingApplications.map(application => {const brief = state.briefs.find(item => item.id === application.briefId); return <div className="application-row" key={application.id}><div><h3>{application.learnerName} <span className="application-meta">for {brief?.title ?? "a brief"}</span></h3><p>{application.contribution}</p><div className="application-meta">Shared with the named Client Representative and reviewer · {new Date(application.createdAt).toLocaleDateString()}</div></div><div className="row-actions"><Status tone="amber">Reviewer: {brief?.reviewerName ?? "Assigned reviewer"}</Status><span className="application-meta">{brief?.reviewerEmail}</span></div></div>;})}</div> : <p className="quiet-empty">No learner requests are waiting on a reviewer.</p>}
        </section>

        <section className="panel partner-section"><div className="panel-heading"><div><h2>Opportunity and referral directory</h2><p>Only Client Representative-confirmed listings appear to learners.</p></div></div>
          {opportunityMessage && <p className="form-success form-message">{opportunityMessage}</p>}
          <form className="compact-form" onSubmit={addOpportunity}><div className="form-grid">
            <div className="field"><label htmlFor="opp-title">Opportunity title</label><input id="opp-title" name="title" placeholder="A real next step" /><FormError>{opportunityErrors.title}</FormError></div>
            <div className="field"><label htmlFor="opp-partner">Client Representative organization</label><input id="opp-partner" name="partnerName" placeholder="Confirmed organization" /><FormError>{opportunityErrors.partnerName}</FormError></div>
            <div className="field full"><label htmlFor="opp-details">What is available?</label><textarea id="opp-details" name="details" placeholder="Describe the opportunity and who it suits." /><FormError>{opportunityErrors.details}</FormError></div>
            <div className="field full"><label htmlFor="opp-route">How should a learner follow up?</label><input id="opp-route" name="route" placeholder="A referral route, public link, or named process" /><FormError>{opportunityErrors.route}</FormError></div>
            <div className="field"><label htmlFor="opp-checker">Who confirmed this?</label><input id="opp-checker" name="checkedBy" placeholder="Name of campus or Client Representative contact" /><FormError>{opportunityErrors.checkedBy}</FormError></div>
            <div className="field full"><label className="check-row"><input type="checkbox" name="confirmedByPartner" /><span>I checked this listing with the Client Representative and have permission to share the stated follow-up route.</span></label><FormError>{opportunityErrors.confirmedByPartner}</FormError></div>
          </div><div className="form-actions"><button className="button button-light button-small" type="submit" name="mode" value="draft">Save draft</button><button className="button button-small" type="submit" name="mode" value="publish">Publish listing</button></div></form>
          {opportunities.length > 0 && <div className="draft-list opportunity-drafts">{opportunities.map(item => <div className="draft-row" key={item.id}><div><h3>{item.title}</h3><p>{item.partnerName} · checked by {item.checkedBy}</p></div><div className="row-actions">{item.status === "draft" && <button className="button button-small" onClick={() => publishOpportunity(item.id)}>{item.confirmedByPartner ? "Publish" : "Confirm & publish"}</button>}<Status tone={item.status === "published" ? "green" : "amber"}>{item.status}</Status></div></div>)}</div>}
        </section>
      </div>
      <aside className="partner-aside"><div className="review-guard"><div className="eyebrow">A USEFUL BRIEF HAS</div><h2>Enough detail to say yes responsibly.</h2><ul><li><span>01</span>A real request from an approved Client Representative</li><li><span>02</span>One bounded outcome and observable criteria</li><li><span>03</span>A named reviewer and agreed feedback window</li><li><span>04</span>Clear time and compensation terms</li></ul></div><div className="local-notice"><span>✳</span><p>Use the Client Representative’s wording and agree on timing, scope, and review before a team begins.</p></div></aside>
    </div>
    </div>
  </>;
}
