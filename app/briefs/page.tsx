import { Link } from "@/components/router-link";
import { useMemo, useState } from "react";
import { useUdyamStore } from "@/components/store-provider";
import { EmptyState, PageHeading, Status } from "@/components/ui";

const filters = ["All briefs", "Paid", "Stipend", "Volunteer"] as const;

export default function BriefsPage() {
  const { state, ready } = useUdyamStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All briefs");
  const results = useMemo(() => state.briefs.filter(brief => {
    const q = query.trim().toLocaleLowerCase();
    const matchesText = !q || `${brief.title} ${brief.partnerName} ${brief.skills.join(" ")}`.toLocaleLowerCase().includes(q);
    const matchesFilter = filter === "All briefs" || brief.commitment.toLowerCase() === filter.toLowerCase();
    return brief.status === "published" && matchesText && matchesFilter;
  }), [state.briefs, query, filter]);

  return <>
    <PageHeading eyebrow="CLIENT REPRESENTATIVE-APPROVED REQUESTS" title="Find a brief worth doing." detail="Every listing has a named reviewer, clear handover, and criteria agreed before a team starts." />
    <div className="filter-panel">
      <div className="search-row"><label className="search-wrap"><span aria-hidden="true">⌕</span><input className="search-input" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by brief, Client Representative, or skill" aria-label="Search briefs" /></label><span className="subtle">{ready ? `${results.length} ${results.length === 1 ? "brief" : "briefs"}` : "Loading briefs"}</span></div>
      <div className="filter-tabs" role="group" aria-label="Filter briefs">{filters.map(item => <button key={item} type="button" className={`filter-tab ${filter === item ? "active" : ""}`} onClick={() => setFilter(item)}>{item}</button>)}</div>
    </div>
    {results.length ? <div className="brief-list results-list">{results.map(brief => <article className="brief-card" key={brief.id}>
      <div className="brief-card-head"><span className="partner-mark">{brief.partnerName.slice(0,1).toUpperCase()}</span><Status tone="green">Client Representative confirmed</Status></div>
      <h2>{brief.title}</h2><span className="partner-line">{brief.partnerName}</span><p className="brief-summary">{brief.context}</p>
      <div className="tag-list">{brief.skills.map(skill => <span className="tag" key={skill}>{skill}</span>)}<span className="tag">{brief.commitment}</span></div>
      <div className="brief-card-bottom"><span>{brief.effortHours} hours · due {brief.deadline}</span><Link className="text-link" href={`/briefs/${brief.id}`}>Read the full brief ↗</Link></div>
    </article>)}</div> : <EmptyState title={query || filter !== "All briefs" ? "No briefs match that search." : "There are no approved briefs yet."} detail={query || filter !== "All briefs" ? "Try a different word or commitment type." : "A brief appears here only after a Client Representative request and reviewer commitment have been confirmed."} href="/client-representative" action="Open Client Representative desk" />}
  </>;
}
