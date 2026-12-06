export type BriefStatus = "draft" | "published" | "closed";
export type Commitment = "paid" | "stipend" | "volunteer";
export type ApplicationStatus = "pending" | "accepted" | "declined";
export type ProjectStatus = "in_progress" | "ready_for_review" | "accepted";
export type MilestoneStatus = "pending" | "in_progress" | "completed";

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
  reviewerEmail: string;
  reviewerCommitment: string;
  acceptanceCriteria: string[];
  milestones: { id: string; title: string; dueDate: string }[];
  clientEmail?: string;
  clientConfirmed: boolean;
  status: BriefStatus;
  createdAt: string;
}

export interface Application {
  id: string;
  briefId: string;
  learnerName: string;
  learnerEmail?: string;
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

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  status: MilestoneStatus;
  updates: CheckIn[];
  updatedAt?: string;
  completedAt?: string;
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
  learnerEmail?: string;
  teamMembers: string[];
  teamEmails?: string[];
  reviewerName: string;
  reviewerEmail: string;
  clientEmail?: string;
  reviewerCommitment: string;
  acceptanceCriteria: { id: string; label: string; complete: boolean }[];
  milestones: Milestone[];
  checkIns: CheckIn[];
  feedback: Feedback[];
  deliverableUrl: string;
  status: ProjectStatus;
  createdAt: string;
  acceptedAt?: string;
  portfolioIncludedFor?: string[];
}

export interface Notification {
  id: string;
  recipientRole: WorkspaceProfile["role"];
  recipientEmail?: string;
  title: string;
  body: string;
  href: string;
  projectId?: string;
  createdAt: string;
  readAt?: string;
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
  notifications: Notification[];
}

export const EMPTY_STATE: UdyamState = {
  profile: null,
  briefs: [],
  applications: [],
  projects: [],
  opportunities: [],
  opportunityActivity: [],
  notifications: [],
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

export function createNotification(
  recipientRole: Notification["recipientRole"],
  recipientEmail: string | undefined,
  title: string,
  body: string,
  href: string,
  projectId?: string,
): Notification {
  return {
    id: createId(),
    recipientRole,
    recipientEmail: recipientEmail?.trim().toLowerCase(),
    title,
    body,
    href,
    projectId,
    createdAt: new Date().toISOString(),
  };
}

export function isBriefReviewer(brief: Brief, profile: WorkspaceProfile | null): boolean {
  if (!profile || profile.role !== "reviewer") return false;
  return brief.reviewerEmail
    ? profile.email?.trim().toLowerCase() === brief.reviewerEmail.trim().toLowerCase()
    : profile.name.trim().toLowerCase() === brief.reviewerName.trim().toLowerCase();
}

export function isAssignedReviewer(project: Project, profile: WorkspaceProfile | null): boolean {
  if (!profile || profile.role !== "reviewer") return false;
  return project.reviewerEmail
    ? profile.email?.trim().toLowerCase() === project.reviewerEmail.trim().toLowerCase()
    : profile.name.trim().toLowerCase() === project.reviewerName.trim().toLowerCase();
}

export function isProjectStudent(project: Project, profile: WorkspaceProfile | null): boolean {
  if (!profile || profile.role !== "student") return false;
  const email = profile.email?.trim().toLowerCase();
  const assignedEmails = project.teamEmails ?? (project.learnerEmail ? [project.learnerEmail] : []);
  if (email && assignedEmails.length) return assignedEmails.some(item => item.trim().toLowerCase() === email);
  return project.teamMembers.includes(profile.name) || project.learnerName === profile.name;
}

export function isProjectClientRepresentative(project: Project, profile: WorkspaceProfile | null): boolean {
  if (!profile || profile.role !== "partner") return false;
  return project.clientEmail
    ? project.clientEmail.trim().toLowerCase() === profile.email?.trim().toLowerCase()
    : project.partnerName === profile.organization;
}
