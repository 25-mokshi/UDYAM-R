import { z } from "zod";

export const loginSchema = z.object({
  name: z.string().trim().min(2, "Enter your name to continue."),
  email: z.string().trim().email("Enter a valid email address.").optional(),
  role: z.enum(["student", "partner", "reviewer", "admin"]),
  organization: z.string().trim().max(100, "Keep the organization name under 100 characters.").optional(),
});

export const briefFormSchema = z.object({
  title: z.string().trim().min(8, "Add a clear title (at least 8 characters)."),
  partnerName: z.string().trim().min(2, "Enter the approved partner’s name."),
  context: z.string().trim().min(30, "Describe the request in at least 30 characters."),
  deliverable: z.string().trim().min(12, "Describe the specific handover."),
  skills: z.string().trim().min(2, "Add at least one skill or discipline."),
  commitment: z.enum(["paid", "stipend", "volunteer"]),
  effortHours: z.coerce.number().int().min(1).max(300),
  deadline: z.string().min(1, "Choose an agreed deadline."),
  reviewerName: z.string().trim().min(2, "Name the reviewer."),
  reviewerCommitment: z.string().trim().min(20, "Describe when and how the reviewer will give feedback."),
  criteria: z.string().trim().min(12, "Add at least one acceptance criterion."),
});

export const applicationFormSchema = z.object({
  learnerName: z.string().trim().min(2, "Enter your name."),
  contribution: z.string().trim().min(20, "Share a little about how you would approach the brief."),
  consentToShare: z.literal(true, { error: "Confirm that your response can be shared with this partner." }),
});

export const checkInSchema = z.object({
  author: z.string().trim().min(2, "Enter your name."),
  body: z.string().trim().min(5, "Add a short useful update."),
});

export const reviewSchema = z.object({
  reviewerName: z.string().trim().min(2, "Enter the reviewer’s name."),
  body: z.string().trim().min(15, "Leave specific, constructive feedback."),
  decision: z.enum(["changes_requested", "accepted"]),
});

export const opportunitySchema = z.object({
  title: z.string().trim().min(5, "Add a clear opportunity title."),
  partnerName: z.string().trim().min(2, "Enter the partner’s name."),
  details: z.string().trim().min(20, "Describe the opportunity and who it suits."),
  route: z.string().trim().min(8, "Explain how a learner can follow up."),
  checkedBy: z.string().trim().min(2, "Name who confirmed this listing."),
  confirmedByPartner: z.boolean(),
});
