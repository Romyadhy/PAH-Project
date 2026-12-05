import type { Lead, LeadActivity, Prisma } from "@prisma/client";
import { company } from "@/config/company";
import { InvalidTransitionError, NotFoundError, ValidationError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import type { CreateLeadInput, ListLeadsQuery, UpdateLeadInput } from "./schemas";
import type { LeadIntent, LeadPriority, LeadSource, LeadStatus } from "./constants";
import { canTransition } from "./status";

export type LeadListItem = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  source: LeadSource;
  status: LeadStatus;
  priority: LeadPriority | null;
  location: string | null;
  propertyType: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  currency: string;
  intent: LeadIntent;
  createdAt: string;
  updatedAt: string;
};

export type LeadDetail = LeadListItem & {
  assignedToId: string | null;
  inquiries: {
    id: string;
    message: string;
    source: LeadSource;
    receivedAt: string;
    extractionStatus: string;
    extractedData: Prisma.JsonValue | null;
  }[];
  activities: {
    id: string;
    type: LeadActivity["type"];
    description: string;
    metadata: Prisma.JsonValue | null;
    createdById: string | null;
    createdAt: string;
  }[];
};

const toListItem = (lead: Lead): LeadListItem => ({
  id: lead.id,
  name: lead.name,
  email: lead.email,
  phone: lead.phone,
  source: lead.source,
  status: lead.status,
  priority: lead.priority,
  location: lead.location,
  propertyType: lead.propertyType,
  budgetMin: lead.budgetMin === null ? null : Number(lead.budgetMin),
  budgetMax: lead.budgetMax === null ? null : Number(lead.budgetMax),
  currency: lead.currency,
  intent: lead.intent,
  createdAt: lead.createdAt.toISOString(),
  updatedAt: lead.updatedAt.toISOString(),
});

export async function createLead(input: CreateLeadInput): Promise<{ id: string }> {
  const source = input.source ?? "manual";
  const lead = await prisma.lead.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      source,
      intent: input.intent ?? "unknown",
      location: input.location,
      propertyType: input.propertyType,
      budgetMin: input.budgetMin,
      budgetMax: input.budgetMax,
      currency: company.currency,
      activities: {
        create: { type: "lead_created", description: `Lead created from ${source}.` },
      },
    },
  });

  return { id: lead.id };
}

export async function updateLead(id: string, input: UpdateLeadInput): Promise<{ id: string }> {
  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Lead not found.");

  if (input.status && input.status !== existing.status) {
    if (!canTransition(existing.status, input.status)) {
      throw new InvalidTransitionError(existing.status, input.status);
    }
  }

  const email = input.email === undefined ? existing.email : input.email;
  const phone = input.phone === undefined ? existing.phone : input.phone;
  if (!email && !phone) {
    throw new ValidationError(
      "CONTACT_REQUIRED",
      "A lead needs an email address or a phone number.",
    );
  }

  // undefined keys are ignored by Prisma, so an omitted field keeps its current value.
  const data: Prisma.LeadUpdateInput = {
    name: input.name,
    email: input.email,
    phone: input.phone,
    source: input.source,
    intent: input.intent,
    location: input.location,
    propertyType: input.propertyType,
    budgetMin: input.budgetMin,
    budgetMax: input.budgetMax,
    status: input.status,
  };

  // Prisma Decimal columns come back as objects; Decimal.equals compares them to the
  // incoming string without a float round trip. Everything else compares as-is.
  const isSame = (current: unknown, next: unknown): boolean => {
    if (current === null || next === null || next === undefined) return current === next;
    if (typeof current === "object" && "equals" in current) {
      return (current as { equals: (value: unknown) => boolean }).equals(next);
    }
    return current === next;
  };

  // Activity descriptions name fields, never values: activity rows are user-visible.
  const changed = Object.entries(data)
    .filter(([field, next]) => next !== undefined && !isSame(existing[field as keyof Lead], next))
    .map(([field]) => field);

  if (changed.length > 0) {
    data.activities = {
      create: { type: "lead_updated", description: `Updated ${changed.join(", ")}.` },
    };
    await prisma.lead.update({ where: { id }, data });
  }

  return { id };
}

export async function addNote(id: string, note: string): Promise<{ id: string }> {
  const exists = await prisma.lead.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw new NotFoundError("Lead not found.");

  const activity = await prisma.leadActivity.create({
    data: { leadId: id, type: "note_added", description: note },
  });

  return { id: activity.id };
}

export async function listLeads(
  input: ListLeadsQuery,
): Promise<{ items: LeadListItem[]; total: number; page: number; pageSize: number }> {
  const where: Prisma.LeadWhereInput = {
    ...(input.status ? { status: input.status } : {}),
    ...(input.priority ? { priority: input.priority } : {}),
    ...(input.source ? { source: input.source } : {}),
    ...(input.location ? { location: input.location } : {}),
    ...(input.q
      ? {
          OR: [
            { name: { contains: input.q, mode: "insensitive" as const } },
            { email: { contains: input.q, mode: "insensitive" as const } },
            { phone: { contains: input.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.lead.count({ where }),
  ]);

  return {
    items: leads.map(toListItem),
    total,
    page: input.page,
    pageSize: input.pageSize,
  };
}

export async function getLead(id: string): Promise<LeadDetail | null> {
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      inquiries: { orderBy: { receivedAt: "desc" } },
      activities: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!lead) return null;

  return {
    ...toListItem(lead),
    assignedToId: lead.assignedToId,
    inquiries: lead.inquiries.map((inquiry) => ({
      id: inquiry.id,
      message: inquiry.message,
      source: inquiry.source,
      receivedAt: inquiry.receivedAt.toISOString(),
      extractionStatus: inquiry.extractionStatus,
      extractedData: inquiry.extractedData,
    })),
    activities: lead.activities.map((activity) => ({
      id: activity.id,
      type: activity.type,
      description: activity.description,
      metadata: activity.metadata,
      createdById: activity.createdById,
      createdAt: activity.createdAt.toISOString(),
    })),
  };
}
