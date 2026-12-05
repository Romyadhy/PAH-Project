export const LEAD_STATUSES = [
  "new",
  "qualified",
  "contacted",
  "appointment_pending",
  "appointment_scheduled",
  "quotation_pending",
  "negotiation",
  "won",
  "lost",
] as const;

export const LEAD_PRIORITIES = ["high", "medium", "low"] as const;

export const LEAD_SOURCES = ["website", "manual", "referral", "demo_import"] as const;

export const LEAD_INTENTS = ["purchase", "rent", "unknown"] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];
export type LeadPriority = (typeof LEAD_PRIORITIES)[number];
export type LeadSource = (typeof LEAD_SOURCES)[number];
export type LeadIntent = (typeof LEAD_INTENTS)[number];
