import type { LeadStatus } from "./constants";

const ALLOWED: Record<LeadStatus, readonly LeadStatus[]> = {
  new: ["qualified", "contacted", "lost"],
  qualified: ["contacted", "appointment_pending", "quotation_pending", "lost"],
  contacted: ["appointment_pending", "quotation_pending", "negotiation", "won", "lost"],
  appointment_pending: ["appointment_scheduled", "contacted", "lost"],
  appointment_scheduled: ["quotation_pending", "negotiation", "won", "lost"],
  quotation_pending: ["negotiation", "won", "lost"],
  negotiation: ["won", "lost"],
  won: [],
  lost: [],
};

export function canTransition(from: LeadStatus, to: LeadStatus): boolean {
  return ALLOWED[from].includes(to);
}

export function getAllowedTransitions(from: LeadStatus): LeadStatus[] {
  return [...ALLOWED[from]];
}
