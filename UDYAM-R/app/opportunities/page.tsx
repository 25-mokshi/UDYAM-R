import { FormEvent, useState } from "react";
import { useUdyamStore } from "@/components/store-provider";
import { EmptyState, PageHeading, Status } from "@/components/ui";
import { createId, formatDate } from "@/lib/models";

export default function OpportunitiesPage() {
  const { state, ready, update } = useUdyamStore();
  const [names, setNames] = useState<Record<string, string>>({});
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const listings = state.opportunities.filter(item => item.status === "published" && item.confirmedByPartner);

  function recordActivity(event: FormEvent<HTMLFormElement>, opportunityId: string) {
    event.preventDefault();
    const name = (names[opportunityId] || "").trim();
    if (name.length < 2 || !consents[opportunityId]) {
      setErrors(current => ({ ...current, [opportunityId]: name.length < 2 ? "Enter your name." : "Choose to save this privately before recording." }));
      return;
    }
    const form = new FormData(event.currentTarget);
    const activity = { id: createId(), opportunityId, learnerName: name, status: form.get("status") === "applied" ? "applied" as const : "interested" as const, createdAt: new Date().toISOString(), consent: true as const };
    update(current => ({ ...current, opportunityActivity: [...current.opportunityActivity.filter(item => !(item.opportunityId === opportunityId && item.learnerName.toLowerCase() === name.toLowerCase())), activity] }));
    setErrors(current => ({ ...current, [opportunityId]: "Activity recorded." }));
  }

  return <>
    <PageHeading eyebrow="VERIFIED NEXT STEPS" title="Good people to know." detail="Listings are visible only after a named campus or Client Representative contact confirms the opportunity and follow-up route." />
    <div className="directory-intro"><div><div className="eyebrow">A SMALL, TRUSTED DIRECTORY</div><h2>Useful introductions, with context.</h2><p>Udyam records who checked a listing and when. A referral is a starting point, not a promise of employment.</p></div><span className="directory-stamp">CONFIRMED<br />BY A PERSON</span></div>
    {!ready ? <div className="loading-surface">Loading verified listings…</div> : listings.length === 0 ? <EmptyState title="No Client Representative-confirmed listings yet." detail="The directory will show only opportunities added by a coordinator and confirmed with the Client Representative contact." href="/client-representative" action="Open Client Representative desk" /> : <div className="directory-list">{listings.map(item => {
      const existing = state.opportunityActivity.find(activity => activity.opportunityId === item.id);
      return <article className="directory-entry" key={item.id}>
        <div className="directory-entry-head"><span className="partner-mark">{item.partnerName.slice(0,1).toUpperCase()}</span><div className="directory-entry-title"><Status tone="green">Client Representative confirmed</Status><h2>{item.title}</h2><p>{item.partnerName}</p></div><span className="checked-date">Checked {formatDate(item.checkedAt)}</span></div>
        <p className="directory-details">{item.details}</p><div className="directory-route"><strong>Follow-up route</strong><span>{item.route}</span></div><div className="directory-checker">Confirmed by {item.checkedBy} · {formatDate(item.checkedAt)}</div>
        <form className="track-form" onSubmit={event => recordActivity(event, item.id)}><div className="track-fields"><div className="field"><label htmlFor={`name-${item.id}`}>Your name</label><input id={`name-${item.id}`} value={names[item.id] ?? existing?.learnerName ?? ""} onChange={event => setNames(current => ({ ...current, [item.id]: event.target.value }))} placeholder="Name" /></div><div className="field"><label htmlFor={`status-${item.id}`}>Your next step</label><select id={`status-${item.id}`} name="status" defaultValue={existing?.status ?? "interested"}><option value="interested">Interested</option><option value="applied">I applied</option></select></div><button className="button button-small" type="submit">Save activity</button></div><label className="checkbox-consent"><input type="checkbox" checked={consents[item.id] ?? false} onChange={event => setConsents(current => ({ ...current, [item.id]: event.target.checked }))} /><span>Keep this activity private in your workspace. It won’t be shared with the Client Representative.</span></label>{errors[item.id] && <p className={errors[item.id].startsWith("Activity") ? "form-success inline-success" : "form-error"} role="status">{errors[item.id]}</p>}</form>
        {existing && <div className="activity-record">Your saved activity: <strong>{existing.status === "applied" ? "Applied" : "Interested"}</strong> · {formatDate(existing.createdAt)}</div>}
      </article>;
    })}</div>}
    <div className="consent-footer"><span>◉</span><p>Your application and referral activity stays private unless you choose to share it.</p></div>
  </>;
}
