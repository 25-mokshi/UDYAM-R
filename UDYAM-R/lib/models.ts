export type BriefStatus = "draft" | "published" | "closed";
export type Commitment = "paid" | "stipend" | "volunteer";
export type ApplicationStatus = "pending" | "accepted" | "declined";
export type ProjectStatus = "in_progress" | "ready_for_review" | "accepted";

export interface Brief {
  id: string;
  title: string;
  partnerName: string;
  context: string;
  deliverable: string;
  skills: string[];
  commitment: Commitment;
  effortHours: number;
  deadline: string;
  reviewerName: string;
  reviewerCommitment: string;
  acceptanceCriteria: string[];
  clientConfirmed: boolean;
  status: BriefStatus;
  createdAt: string;
}

export interface Application {
  id: string;
  briefId: string;
  learnerName: string;
  contribution: string;
  consentToShare: boolean;
  status: ApplicationStatus;
  createdAt: string;
  projectId?: string;
}

export interface CheckIn {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface Feedback {
  id: string;
  reviewerName: string;
  body: string;
  decision: "changes_requested" | "accepted";
  createdAt: string;
}

export interface Project {
  id: string;
  briefId: string;
  title: string;
  partnerName: string;
  briefContext: string;
  deliverable: string;
  learnerName: string;
  teamMembers: string[];
  reviewerName: string;
  reviewerCommitment: string;
  acceptanceCriteria: { id: string; label: string; complete: boolean }[];
  checkIns: CheckIn[];
  feedback: Feedback[];
  deliverableUrl: string;
  status: ProjectStatus;
  createdAt: string;
  acceptedAt?: string;
}

export interface Opportunity {
  id: string;
  title: string;
  partnerName: string;
  details: string;
  route: string;
  checkedBy: string;
  checkedAt: string;
  confirmedByPartner: boolean;
  status: "draft" | "published";
}

export interface OpportunityActivity {
  id: string;
  opportunityId: string;
  learnerName: string;
  status: "interested" | "applied";
  createdAt: string;
  consent: true;
}

export interface WorkspaceProfile {
  name: string;
  email?: string;
  role: "student" | "partner" | "reviewer" | "admin";
  organization?: string;
}

export interface UdyamState {
  profile: WorkspaceProfile | null;
  briefs: Brief[];
  applications: Application[];
  projects: Project[];
  opportunities: Opportunity[];
  opportunityActivity: OpportunityActivity[];
}

export const EMPTY_STATE: UdyamState = {
  profile: null,
  briefs: [],
  applications: [],
  projects: [],
  opportunities: [],
  opportunityActivity: [],
};

export function createId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(date);
}
