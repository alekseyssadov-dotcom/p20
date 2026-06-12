import { z } from "zod";

export const leadSchema = z.object({
  name: z.string().min(1, "Name is required"),
  firstName: z.string().optional().nullable().transform(v => v ?? ""),
  lastName: z.string().optional().nullable().transform(v => v ?? ""),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  companyName: z.string().optional().nullable(),
  source: z.enum(["site", "email", "phone", "referral", "manual"]),
  status: z.enum(["new", "contacted", "qualified", "disqualified", "converted"]).optional(),
  notes: z.string().optional().nullable(),
  budget: z.number().positive().optional().nullable(),
});

export const accountSchema = z.object({
  name: z.string().min(1, "Name is required"),
  industry: z.string().optional().nullable(),
  website: z.string().min(1, "Website is required").optional().nullable().or(z.literal("")),
  phone: z.string().min(1, "Phone is required").optional().nullable().or(z.literal("")),
  address: z.string().optional().nullable(),
});

export const contactSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  position: z.string().optional().nullable(),
  accountId: z.string().min(1, "Account is required"),
});

export const opportunitySchema = z.object({
  name: z.string().min(1, "Name is required"),
  amount: z.number().optional().nullable(),
  closeDate: z.string().datetime().optional().nullable(),
  accountId: z.string().min(1, "Account is required"),
  stageId: z.string().min(1, "Stage is required"),
  contactIds: z.array(z.string()).optional(),
  contractData: z.string().optional().nullable(),
  contactFirstName: z.string().optional().nullable().transform(v => v ?? ""),
  contactLastName: z.string().optional().nullable().transform(v => v ?? ""),
});

export const activitySchema = z.object({
  type: z.enum(["note", "task"]),
  content: z.string().min(1, "Content is required"),
  dueDate: z.string().datetime().optional().nullable(),
  done: z.boolean().optional(),
  entityType: z.string().min(1),
  entityId: z.string().min(1),
});

export const convertLeadSchema = z.object({
  createOpportunity: z.boolean().optional(),
  opportunityName: z.string().optional(),
  opportunityAmount: z.number().positive().optional().nullable(),
});

export type LeadInput = z.infer<typeof leadSchema>;
export type AccountInput = z.infer<typeof accountSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
export type OpportunityInput = z.infer<typeof opportunitySchema>;
export type ActivityInput = z.infer<typeof activitySchema>;
export type ConvertLeadInput = z.infer<typeof convertLeadSchema>;
