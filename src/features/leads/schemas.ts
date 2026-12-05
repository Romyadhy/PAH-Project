import { z } from "zod";
import { LEAD_INTENTS, LEAD_PRIORITIES, LEAD_SOURCES, LEAD_STATUSES } from "./constants";

// Runs before coercion so a blank form field is "missing", never 0. null passes through
// untouched, which is how updateLeadSchema distinguishes "clear this field" from "keep it".
const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

// Normalizes money to a decimal string for Prisma's Decimal column; never a float.
const moneySchema = z
  .union([
    z.number().finite().min(0).max(1_000_000_000),
    z
      .string()
      .trim()
      .regex(/^\d{1,10}(\.\d{1,2})?$/),
  ])
  .transform((value) => String(value));

const optionalMoney = z.preprocess(emptyToUndefined, moneySchema.optional());
const nullableMoney = z.preprocess(emptyToUndefined, moneySchema.nullish());

const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().min(1).max(max).optional());

const nullableText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().min(1).max(max).nullish());

const email = z.string().trim().pipe(z.email());

const optionalEmail = z.preprocess(emptyToUndefined, email.optional());
const nullableEmail = z.preprocess(emptyToUndefined, email.nullish());

const budgetOrder = (data: { budgetMin?: string | null; budgetMax?: string | null }) =>
  data.budgetMin == null ||
  data.budgetMax == null ||
  Number(data.budgetMin) <= Number(data.budgetMax);

const budgetOrderIssue = {
  message: "Budget minimum cannot exceed the budget maximum.",
  path: ["budgetMax"],
};

export const leadFieldsSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: optionalEmail,
  phone: optionalText(50),
  source: z.enum(LEAD_SOURCES).optional(),
  intent: z.enum(LEAD_INTENTS).optional(),
  location: optionalText(120),
  propertyType: optionalText(120),
  budgetMin: optionalMoney,
  budgetMax: optionalMoney,
});

export const createLeadSchema = leadFieldsSchema
  .refine((data) => Boolean(data.email ?? data.phone), {
    message: "A lead needs an email address or a phone number.",
    path: ["email"],
  })
  .refine(budgetOrder, budgetOrderIssue);

export const updateLeadSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120).optional(),
    email: nullableEmail,
    phone: nullableText(50),
    source: z.enum(LEAD_SOURCES).optional(),
    intent: z.enum(LEAD_INTENTS).optional(),
    location: nullableText(120),
    propertyType: nullableText(120),
    budgetMin: nullableMoney,
    budgetMax: nullableMoney,
    status: z.enum(LEAD_STATUSES).optional(),
  })
  .refine(budgetOrder, budgetOrderIssue);

export const listLeadsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  q: optionalText(120),
  status: z.preprocess(emptyToUndefined, z.enum(LEAD_STATUSES).optional()),
  priority: z.preprocess(emptyToUndefined, z.enum(LEAD_PRIORITIES).optional()),
  source: z.preprocess(emptyToUndefined, z.enum(LEAD_SOURCES).optional()),
  location: optionalText(120),
});

export const extractedDataSchema = z.object({
  intent: z.enum(LEAD_INTENTS).optional(),
  propertyType: z.string().optional(),
  location: z.string().optional(),
  budget: z
    .object({
      min: nullableMoney,
      max: nullableMoney,
      currency: z.string().optional(),
    })
    .optional(),
  bedrooms: z.number().int().nonnegative().nullish(),
  preferredContactMethod: z.string().optional(),
  requestedAction: z.string().optional(),
  summary: z.string().optional(),
  missingInformation: z.array(z.string()).optional(),
  requiresHumanReview: z.boolean().optional(),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type ListLeadsQuery = z.infer<typeof listLeadsQuerySchema>;
