import "dotenv/config";
import { Prisma, PrismaClient } from "@prisma/client";
import { company } from "../src/config/company";

const prisma = new PrismaClient();

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

const properties = [
  {
    id: "seed-prop-apt-rv-001",
    referenceCode: "APT-RV-001",
    title: "Riverside Loft",
    description: "Two-bedroom riverside apartment with open-plan living and a private balcony.",
    type: "apartment",
    location: "Riverside",
    price: "450000",
    bedrooms: 2,
    bathrooms: 2,
  },
  {
    id: "seed-prop-th-hc-002",
    referenceCode: "TH-HC-002",
    title: "Hillcrest Townhouse",
    description: "Three-bedroom townhouse on a quiet street in Hillcrest with a small garden.",
    type: "townhouse",
    location: "Hillcrest",
    price: "620000",
    bedrooms: 3,
    bathrooms: 3,
  },
  {
    id: "seed-prop-land-ot-003",
    referenceCode: "LAND-OT-003",
    title: "Old Town Plot",
    description: "Vacant building plot in Old Town with road access and utilities at the boundary.",
    type: "land",
    location: "Old Town",
    price: "210000",
    bedrooms: null,
    bathrooms: null,
  },
] as const;

const leads = [
  {
    id: "seed-lead-riverside",
    name: "Maya Chen",
    email: "maya.chen@example.com",
    phone: null,
    source: "website" as const,
    status: "new" as const,
    priority: "high" as const,
    intent: "purchase" as const,
    propertyType: "apartment",
    location: "Riverside",
    budgetMin: null,
    budgetMax: "450000",
    createdAt: daysAgo(3),
  },
  {
    id: "seed-lead-hillcrest",
    name: "Daniel Okafor",
    email: "daniel.okafor@example.com",
    phone: null,
    source: "referral" as const,
    status: "contacted" as const,
    priority: "medium" as const,
    intent: "rent" as const,
    propertyType: "townhouse",
    location: "Hillcrest",
    budgetMin: null,
    budgetMax: "3200",
    createdAt: daysAgo(2),
  },
  {
    id: "seed-lead-oldtown",
    name: "Priya Nair",
    email: "priya.nair@example.com",
    phone: null,
    source: "website" as const,
    status: "new" as const,
    priority: "low" as const,
    intent: "purchase" as const,
    propertyType: "land",
    location: "Old Town",
    budgetMin: null,
    budgetMax: null,
    createdAt: daysAgo(1),
  },
  {
    id: "seed-lead-incomplete",
    name: "Sam Rivera",
    email: "sam.rivera@example.com",
    phone: null,
    source: "manual" as const,
    status: "new" as const,
    priority: "low" as const,
    intent: "unknown" as const,
    propertyType: null,
    location: null,
    budgetMin: null,
    budgetMax: null,
    createdAt: daysAgo(0),
  },
];

const inquiries = [
  {
    id: "seed-inquiry-riverside",
    leadId: "seed-lead-riverside",
    message:
      "Hello, I am looking for a 2-bedroom apartment around Riverside. My budget is approximately USD 450,000. I am interested in purchasing and would like to arrange a viewing next week. Please contact me by email.",
    source: "website" as const,
    receivedAt: daysAgo(3),
    extractionStatus: "completed",
    extractedData: {
      intent: "purchase",
      propertyType: "apartment",
      location: "Riverside",
      budget: { min: null, max: 450000, currency: company.currency },
      bedrooms: 2,
      preferredContactMethod: "email",
      requestedAction: "property_viewing",
      summary: "Customer is interested in purchasing a two-bedroom apartment in Riverside.",
      missingInformation: [],
      requiresHumanReview: true,
    } satisfies Prisma.InputJsonObject,
  },
  {
    id: "seed-inquiry-hillcrest",
    leadId: "seed-lead-hillcrest",
    message:
      "Hi, we are looking for a three-bedroom townhouse to rent in Hillcrest with a garden. Our budget is around USD 3,200 per month. A viewing this week would be great.",
    source: "referral" as const,
    receivedAt: daysAgo(2),
    extractionStatus: "pending",
    extractedData: Prisma.JsonNull,
  },
  {
    id: "seed-inquiry-incomplete",
    leadId: "seed-lead-incomplete",
    message: "I saw one of your listings and I am interested. Please email me the details.",
    source: "manual" as const,
    receivedAt: daysAgo(0),
    extractionStatus: "completed",
    extractedData: {
      intent: "unknown",
      missingInformation: ["budget"],
      requiresHumanReview: true,
    } satisfies Prisma.InputJsonObject,
  },
];

const activities = [
  {
    id: "seed-activity-riverside-created",
    leadId: "seed-lead-riverside",
    type: "lead_created" as const,
    description: "Lead created from website inquiry.",
    createdAt: daysAgo(3),
  },
  {
    id: "seed-activity-hillcrest-created",
    leadId: "seed-lead-hillcrest",
    type: "lead_created" as const,
    description: "Lead created from referral.",
    createdAt: daysAgo(2),
  },
  {
    id: "seed-activity-oldtown-created",
    leadId: "seed-lead-oldtown",
    type: "lead_created" as const,
    description: "Lead captured from website visit (no inquiry stored).",
    createdAt: daysAgo(1),
  },
  {
    id: "seed-activity-incomplete-created",
    leadId: "seed-lead-incomplete",
    type: "lead_created" as const,
    description: "Lead created manually.",
    createdAt: daysAgo(0),
  },
  {
    id: "seed-activity-riverside-note",
    leadId: "seed-lead-riverside",
    type: "note_added" as const,
    description: "Customer asked for a viewing next week; waiting on confirmation.",
    createdAt: daysAgo(2),
  },
];

async function main() {
  for (const property of properties) {
    const data = { ...property, currency: company.currency };
    await prisma.property.upsert({ where: { id: property.id }, create: data, update: data });
  }

  for (const lead of leads) {
    const data = { ...lead, currency: company.currency };
    await prisma.lead.upsert({ where: { id: lead.id }, create: data, update: data });
  }

  for (const inquiry of inquiries) {
    await prisma.inquiry.upsert({
      where: { id: inquiry.id },
      create: inquiry,
      update: inquiry,
    });
  }

  const activityIds = activities.map((activity) => activity.id);

  await prisma.$transaction([
    prisma.leadActivity.deleteMany({ where: { id: { in: activityIds } } }),
    prisma.leadActivity.createMany({ data: activities }),
  ]);

  const [leadCount, propertyCount, inquiryCount, activityCount] = await Promise.all([
    prisma.lead.count(),
    prisma.property.count(),
    prisma.inquiry.count(),
    prisma.leadActivity.count(),
  ]);

  console.log(
    `Database now has ${leadCount} leads, ${propertyCount} properties, ${inquiryCount} inquiries, ${activityCount} activities.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
