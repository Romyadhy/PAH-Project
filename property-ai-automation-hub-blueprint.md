# Property AI Automation Hub

## Project Blueprint, Product Requirements & Implementation Guide

> **Project type:** Independent portfolio project\
> **Project status:** Prototype / Work in Progress\
> **Primary purpose:** Demonstrate practical full-stack engineering,
> workflow automation, API integration, and AI-assisted business
> operations.\
> **Business domain:** Property sales and rentals. The product is
> configured for one fictional property company, and the same code can be
> reused by any property business by changing its configuration. It is
> not a multi-tenant SaaS product.\
> **Important:** This is a personal portfolio project. It is not an
> official product, internal system, or endorsed project of any real
> estate company.

------------------------------------------------------------------------

## Design Decisions (Settled)

These were decided during planning and are not open for re-litigation
unless the requirements change.

### Approaches considered

**How far to generalize the platform.** Three options were weighed.

1.  *Config-driven property platform* — keep the property domain, move
    company name, currency, timezone, locations and property types into
    config. Any property business could deploy it by editing config.
2.  *Industry-neutral platform* — rename the domain to Contact / Deal /
    Product / Offer so any sales business fits.
3.  *Rebrand only* — keep the property domain and logic exactly as
    written, replace Bali-specific values with neutral fictional ones.

Option 3 was chosen. It is the smallest change, keeps the property demo
concrete and gives the quotation logic something real to calculate.
Option 2 would produce a more generic "platform" story but a blander demo
and a weaker quotation exercise. Option 1 is only marginally more work
than option 3 and is folded in as a single config module, but the product
remains a property platform, not a CRM.

### Decisions

**Scope of "any company": rebrand only.** The domain stays property
sales: leads, properties, quotations. The platform is not
industry-neutral and does not become a configurable CRM. The README
says "configurable for any property business", never "works for any
industry". Multi-tenancy, per-company custom fields, and a no-code
workflow builder are out of scope.

**Neutral fictional company.** No Bali, no Indonesia, no IDR, no
WhatsApp branding, no real or implied company. Company name, currency,
timezone, locations, and property types live in one configuration
module (`config/company.ts`) and are read by the seed data and UI. The
default demo company is `Harborview Property Group`, currency `USD`,
timezone `UTC`.

**One backend.** Next.js App Router route handlers, not a separate
Express/Fastify service. A second API layer would duplicate validation
and domain services for no portfolio gain; the work being demonstrated
lives in the domain and workflow layers, not HTTP transport. The MCP
server (Phase 8) is a second entrypoint in the same repository that
imports the same domain services.

**Sync workflow runner first.** A code-defined workflow registry plus a
synchronous runner behind a `WorkflowRunner` interface. Redis/BullMQ is
added only when a concrete need appears, and the interface keeps that
swap local.

**MCP scope.** Read-only tools first, then draft-only write tools that
queue for human approval. The agent never approves, sends, or prices.
Rationale, tool list, and safety boundaries are in section 11.

**Rebrand map.** Bali/Uluwatu/Canggu/Ubud → Riverside/Hillcrest/Old
Town. IDR billions → USD. Villa → apartment/townhouse. WhatsApp → email
or web form. `VILLA-UW-001` → `APT-RV-001` and so on.

------------------------------------------------------------------------

## 1. Project Overview

**Property AI Automation Hub** is a prototype platform that demonstrates
how a property business could manage incoming customer inquiries and
automate parts of its sales operations.

The platform brings together:

-   Lead capture and lead management.
-   Lead qualification and intent extraction.
-   Rule-based workflow automation.
-   AI-assisted text understanding and response drafting.
-   Appointment scheduling.
-   Quotation generation.
-   Follow-up task management.
-   Integration points for external services.
-   Workflow execution history and operational monitoring.

The project should demonstrate a working end-to-end system, not merely a
static dashboard or a collection of disconnected UI screens.

The prototype will use **dummy property listings, fictional customer
profiles, simulated inquiries, and test integrations**. It should be
architected so that real services and real business data could be
connected in a later phase, but it must not imply that those production
integrations already exist.

### 1.1 Product vision

Build a small but coherent automation platform that receives a property
inquiry, extracts useful information, creates or updates a lead,
evaluates the lead using deterministic business rules, and triggers
appropriate next steps.

Example:

1.  A prospective customer submits an inquiry about an apartment.
2.  The system stores the inquiry and creates a lead.
3.  The qualification process extracts location, budget, property type,
    intent, and preferred contact time.
4.  The workflow engine evaluates the lead against configurable rules.
5.  The system recommends or queues a follow-up action.
6.  A sales operator can schedule an appointment and generate a draft
    quotation.
7.  Every important action is recorded in an activity log.

The user should be able to follow this process in the dashboard and
inspect what happened at each stage.

### 1.2 Main design principle

**AI interprets and assists; deterministic application logic controls
business actions.**

For example: - An AI model may extract a customer's budget or summarize
an inquiry. - Application code validates the extracted values. -
Business rules determine lead priority and workflow eligibility. - A
quotation is calculated from stored property and pricing data, not
invented by the AI. - Important external actions should require
confirmation or approval in the prototype.

Never allow an LLM response alone to authorize a payment, commit a
property reservation, promise availability, or send a binding quotation.

------------------------------------------------------------------------

## 2. Goals and Non-Goals

### 2.1 Goals

The prototype should:

1.  Provide a clear end-to-end lead management workflow.
2.  Demonstrate a backend API with validation and persistent data
    storage.
3.  Demonstrate event-driven or queue-backed workflow execution.
4.  Separate workflow rules from UI components.
5.  Include an AI-assisted qualification capability with a safe
    fallback.
6.  Provide a credible integration architecture for external tools.
7.  Expose workflow status, execution history, and errors in the
    dashboard.
8.  Be easy to run locally and explain during a technical interview.
9.  Use dummy data and clearly label simulated functionality.
10. Be structured so future features can be added without rewriting the
    entire application.

### 2.2 Non-goals for the first prototype

Do not attempt to build all of the following in the initial version:

-   A complete commercial CRM product.
-   A real property marketplace or public listing portal.
-   Real payment processing.
-   Legally binding offers, contracts, or quotations.
-   A production messaging service (WhatsApp, SMS, or similar).
-   A production-grade multi-tenant SaaS platform.
-   Autonomous negotiation or autonomous price setting.
-   A complex visual no-code workflow builder.
-   Real customer data collection.
-   Every possible social-media or property-platform integration.

Keep the first version focused on a reliable, demonstrable workflow.

------------------------------------------------------------------------

## 3. Intended Users and Roles

For the prototype, support two roles conceptually. Full role-based
access control can be implemented later if it is not necessary for the
first milestone.

### 3.1 Admin / Sales Manager

Can: - View dashboard metrics. - View and manage all leads. - Inspect
lead details and activity history. - Review workflow executions. -
Configure or inspect automation rules. - Review generated quotation
drafts. - Approve or reject actions that require human confirmation.

### 3.2 Sales Agent

Can: - View assigned leads. - Update lead status. - Add notes. -
Schedule appointments. - Prepare follow-up actions. - Generate quotation
drafts. - Mark tasks as completed.

### 3.3 Demo mode

The initial prototype may use a single local demo account. Clearly
indicate that authentication and permissions are simplified if full
authorization is not implemented.

### 3.4 Company configuration

The product is built for one deployment serving one fictional property
company. Everything company-specific lives in a single configuration
module (`config/company.ts`): company name, default currency, timezone,
the list of locations, and the list of property types. The module reads
optional environment overrides (`COMPANY_NAME`, `DEFAULT_CURRENCY`,
`APP_TIMEZONE`), falling back to the fictional defaults. Seed data, demo
labels, and UI headings read from it. Deploying for a different property
business means editing that file and the seed data, not changing domain
logic.

This is intentionally not multi-tenancy, not per-company custom fields,
and not a settings engine. The README must say so plainly: the platform is
configurable for a property business, not industry-neutral.

------------------------------------------------------------------------

## 4. Core Domain Concepts

Use consistent terminology throughout the application and documentation.

### 4.1 Lead

A person or organization that has expressed interest in a property.

Suggested fields: - Full name. - Email. - Phone number. - Source
(website form, manual entry, referral, demo import). - Interested
property. - Property type. - Preferred location. - Budget minimum and
maximum. - Purchase or rental intent. - Preferred contact method. -
Preferred contact time. - Lead status. - Lead score or priority. -
Assigned sales agent. - Created and updated timestamps.

### 4.2 Inquiry

The original message or request received from a prospective customer.

Keep the raw inquiry text. Store extracted/normalized information
separately so the original message is not lost.

### 4.3 Property

A fictional property listing used for demonstration.

Suggested fields: - Name/title. - Slug or reference code. -
Description. - Property type. - Location. - Price. - Currency. -
Bedrooms. - Bathrooms. - Land/building area where applicable. -
Availability status (dummy status). - Cover image URL or local
placeholder. - Created and updated timestamps.

All property data must be explicitly marked as demo data. Do not present
dummy availability or pricing as real market information.

### 4.4 Workflow

A named automation definition containing a trigger, conditions, and
actions.

Examples: - New lead received. - High-priority lead detected. -
Appointment requested. - Quotation draft approved. - Follow-up overdue.

### 4.5 Workflow execution

A single run of a workflow, with: - Trigger event. - Execution status. -
Start and finish timestamps. - Steps executed. - Step results. - Retry
count. - Error details, if any. - Related lead or appointment.

### 4.6 Appointment

A proposed or scheduled meeting/call associated with a lead.

For the prototype, appointment scheduling can be internal to the app.
External calendar synchronization can be a later integration.

### 4.7 Quotation

A draft estimate generated from deterministic property/pricing data.

A quotation must have: - Reference number. - Related lead. - Related
property. - Line items or price breakdown. - Currency. - Validity period
(demo only). - Status: draft, pending approval, approved, rejected, or
archived. - Created by / approved by where relevant. - Timestamp.

Clearly label quotations as **Demo / Not a binding offer**.

------------------------------------------------------------------------

## 5. Main User Journey

The primary demonstration should be a complete flow from inquiry to
follow-up.

### Scenario: A customer is interested in an apartment in Riverside

Example dummy inquiry:

> Hello, I am looking for a 2-bedroom apartment around Riverside. My
> budget is approximately USD 450,000. I am interested in purchasing and
> would like to arrange a viewing next week. Please contact me by email.

Expected system behavior:

1.  **Receive inquiry**
    -   Accept the inquiry through a web form or demo endpoint.
    -   Validate required fields.
    -   Save the raw message.
    -   Create a lead with source `website`.
2.  **Extract information**
    -   Extract intent: `purchase`.
    -   Extract property type: `apartment`.
    -   Extract location: `Riverside`.
    -   Extract budget: approximately USD 450,000.
    -   Extract bedrooms: 2.
    -   Extract preferred contact method: email.
    -   Extract requested action: property viewing.
    -   Store extraction result and confidence/validation metadata if
        available.
3.  **Qualify lead**
    -   Apply deterministic rules.
    -   Assign a priority such as `high`, `medium`, or `low`.
    -   Record why the priority was assigned.
    -   Do not pretend that a heuristic score is a validated predictive
        model.
4.  **Run automation**
    -   Create a follow-up task.
    -   Notify the dashboard/activity feed.
    -   If the customer requested a viewing, create an appointment
        request or a pending scheduling task.
    -   Record each workflow step.
5.  **Sales review**
    -   Sales agent opens the lead.
    -   Reviews the original inquiry and extracted fields.
    -   Corrects any inaccurate extracted values.
    -   Confirms the next action.
6.  **Appointment**
    -   Sales agent proposes a date/time.
    -   Store the appointment in the app.
    -   In the initial prototype, do not claim that an external calendar
        event was created unless an actual integration has been
        implemented and tested.
7.  **Quotation**
    -   Sales agent selects a demo property.
    -   The backend calculates a draft using stored pricing data.
    -   The draft requires human review/approval.
    -   Show a visible `Demo — Not a binding offer` label.
8.  **Audit**
    -   The lead timeline shows inquiry received, qualification
        completed, workflow triggered, task created, appointment
        proposed, and quotation drafted.
    -   The workflow execution page shows successful and failed steps.

------------------------------------------------------------------------

## 6. Functional Requirements

### 6.1 Dashboard

Display useful operational information: - Total leads. - New leads. -
Leads by status. - Leads by source. - High-priority leads. - Pending
follow-up tasks. - Upcoming appointments. - Recent workflow
executions. - Workflow success/failure counts.

Dashboard metrics must be calculated from database records. Do not
hardcode numbers in production UI components. Seed data may be used for
the demo.

### 6.2 Lead management

Required capabilities: - List leads with pagination or reasonable
limits. - Search by name, email, or phone. - Filter by status, source,
priority, and location. - View lead details. - Create a lead manually. -
Edit lead information. - Update status. - Assign a sales agent (may be
simplified). - Add internal notes. - View activity timeline. - View raw
inquiry and extracted information separately.

Suggested statuses: - `new` - `qualified` - `contacted` -
`appointment_pending` - `appointment_scheduled` - `quotation_pending` -
`negotiation` - `won` - `lost`

Use a controlled enum or validated string union. Avoid arbitrary status
values.

### 6.3 Lead qualification

Qualification should combine: - AI-assisted extraction (optional in the
earliest milestone). - Deterministic validation. - Explicit business
rules.

Example rules (configurable and clearly identified as demo rules): - A
lead with a stated budget, target location, and purchase/rental intent
may be marked `qualified`. - A lead requesting a viewing may receive a
follow-up task. - A lead with incomplete contact details should be
flagged for manual review. - Priority can be based on transparent rules
such as completeness, stated intent, and requested next step.

Do not use opaque AI-generated scores as the only reason for
prioritization. Show the reason behind a priority.

### 6.4 Workflow automation

Implement a small workflow engine, not a hardcoded chain hidden inside a
route handler.

Initial triggers: - `inquiry.received` - `lead.created` -
`lead.qualified` - `appointment.requested` - `quotation.created` -
`quotation.approved`

Initial actions: - Create follow-up task. - Add lead activity. - Change
lead status when allowed. - Create appointment request. - Create
quotation draft. - Create an in-app notification. - Send a simulated
notification in demo mode.

The first version ships exactly six workflows, listed in section 10.5.
Do not add more until those six run end to end.

Workflow requirements: - Workflow definition has a name, description,
trigger, conditions, actions, and enabled state. - Each execution has a
traceable ID. - Each step records its status and output summary. -
Failures are recorded with safe error details. - A failed step should
not silently appear successful. - Support retry where appropriate. -
Prevent duplicate processing of the same event where practical.

For the first version, a simple code-defined workflow registry is
acceptable. A visual drag-and-drop builder is explicitly out of scope.

### 6.5 AI-assisted inquiry understanding

AI may be used to: - Extract structured fields from inquiry text. -
Categorize customer intent. - Summarize the inquiry. - Draft a suggested
response for a human to review.

The AI integration must: - Be isolated behind a service/interface. - Use
structured output with schema validation. - Handle malformed or
incomplete model output. - Handle timeout and provider errors. - Avoid
exposing API keys to the browser. - Avoid sending unnecessary personal
data to an AI provider. - Provide a deterministic fallback when no API
key is configured. - Clearly identify AI-generated content as a
suggestion.

Suggested structured output:

``` json
{
  "intent": "purchase",
  "propertyType": "apartment",
  "location": "Riverside",
  "budget": {
    "min": null,
    "max": 450000,
    "currency": "USD"
  },
  "bedrooms": 2,
  "preferredContactMethod": "email",
  "requestedAction": "property_viewing",
  "summary": "Customer is interested in purchasing a two-bedroom apartment in Riverside.",
  "missingInformation": [],
  "requiresHumanReview": true
}
```

Treat this as an example schema, not guaranteed model output. Validate
all fields in application code.

### 6.6 Appointment management

Required: - Create an appointment request from a lead. - Propose
date/time. - Store appointment status. - Show upcoming and past
appointments. - Link appointment to lead. - Add notes.

Suggested statuses: - `requested` - `proposed` - `confirmed` -
`completed` - `cancelled`

Initial version: internal scheduling only. Google Calendar or other
calendar integration is a future milestone unless actually implemented.

### 6.7 Quotation generation

Required: - Generate a quotation draft from selected property and stored
pricing. - Calculate totals on the backend. - Store a snapshot of
relevant pricing details so later property changes do not silently
rewrite an existing quotation. - Support approval/rejection. - Show a
clear demo disclaimer.

Never ask an AI model to invent or decide the final property price. The
backend must calculate totals using validated stored data and
deterministic formulas.

### 6.8 Activity timeline and audit history

Record important events: - Lead created. - Lead updated. - Inquiry
received. - AI extraction completed or failed. - Qualification result
assigned. - Workflow started/completed/failed. - Follow-up task
created/completed. - Appointment requested/proposed/confirmed. -
Quotation created/approved/rejected.

Do not store secrets, API keys, or unnecessary sensitive data in logs.

### 6.9 Integration settings / demo adapters

Provide a clear separation between real integrations and simulated
adapters.

Examples: - `NotificationProvider`: simulated in-app notification now;
email provider later. - `CalendarProvider`: internal appointment storage
now; Google Calendar later. - `MessagingProvider`: simulated message
now; SMS or email provider later. - `AIProvider`: real LLM provider when
configured; deterministic mock fallback otherwise.

The UI and documentation must show whether a capability is `Simulated`,
`Configured`, or `Connected`. Do not label a simulated action as a real
external delivery.

------------------------------------------------------------------------

## 7. Technical Architecture

Use a modular monolith for the first prototype. Avoid microservices
until there is a demonstrated need.

### 7.1 Suggested stack

Preferred stack for this portfolio project:

**Frontend** - Next.js (App Router). - React. - TypeScript. - Tailwind
CSS. - shadcn/ui for components. - Server components plus route handlers,
used consistently; no competing data layer.

**Backend** - Node.js. - TypeScript. - Next.js route handlers only. There
is exactly one backend entrypoint; do not add a separate Express/Fastify
service. A second API layer would duplicate validation and domain
services without adding portfolio value, because the interesting work is
in the domain and workflow layers, not in HTTP transport. The MCP server
is a second entrypoint in the same repository importing the same domain
services, not a second API.

**Database** - PostgreSQL. - Prisma ORM (or another ORM, but use one
consistently). - Migrations and seed scripts.

**Background jobs** - Redis + BullMQ when asynchronous jobs are
introduced. - For the earliest milestone, a simple synchronous workflow
runner may be acceptable, but keep the design ready for a queue.

**AI** - Provider-agnostic AI service interface. - Structured output /
tool calling where supported. - MCP server as a separate integration
milestone, not a prerequisite for the first working release.

**Testing** - Vitest or Jest for unit/integration tests. - Playwright
for critical end-to-end flows, if time permits.

**Development and deployment** - Docker Compose for local PostgreSQL and
Redis. - `.env.example` with placeholders only. - Deployment target can
be chosen later. Do not commit secrets.

### 7.2 High-level architecture

``` text
[Web Dashboard / Inquiry Form]
              |
              v
       [Application API]
              |
      +-------+--------+
      |                |
      v                v
 [PostgreSQL]     [Event Publisher]
                       |
                       v
                [Workflow Runner]
                       |
             +---------+----------+
             |         |          |
             v         v          v
         [Rules]   [AI Service] [Job Queue]
             |         |          |
             +---------+----------+
                       |
                       v
              [Integration Adapters]
               /       |        \
              v        v         v
          [Email]  [Calendar] [Messaging]
          (mock)     (mock)      (mock)
```

This diagram describes the intended architecture. Implement only the
parts required by the current milestone and document which adapters are
simulated.

### 7.3 Architectural principles

-   Keep business logic out of React components.
-   Keep route handlers thin.
-   Validate incoming data at the API boundary.
-   Use typed domain models.
-   Keep AI provider calls behind an interface.
-   Keep external integrations behind adapters.
-   Persist workflow execution state.
-   Make errors observable.
-   Avoid duplicate side effects on retries.
-   Keep secrets on the server.
-   Use database transactions where multiple related records must remain
    consistent.

------------------------------------------------------------------------

## 8. Suggested Data Model

This is a starting point, not a mandate to implement every table
immediately.

### 8.1 Entities

**Lead** - `id` - `name` - `email` - `phone` - `source` - `status` -
`priority` - `location` - `propertyType` - `budgetMin` - `budgetMax` -
`currency` - `intent` - `assignedToId` (optional) - `createdAt` -
`updatedAt`

**Inquiry** - `id` - `leadId` - `message` - `source` - `receivedAt` -
`extractionStatus` - `extractedData` (JSON, validated before use)

**Property** - `id` - `title` - `referenceCode` - `description` -
`type` - `location` - `price` - `currency` - `bedrooms` - `bathrooms` -
`availabilityStatus` - `createdAt` - `updatedAt`

**LeadActivity** - `id` - `leadId` - `type` - `description` - `metadata`
(JSON) - `createdAt` - `createdById` (optional)

**WorkflowDefinition** - `id` - `name` - `description` - `trigger` -
`conditions` (JSON or typed configuration) - `actions` (JSON or typed
configuration) - `enabled` - `createdAt` - `updatedAt`

**WorkflowExecution** - `id` - `workflowDefinitionId` - `eventId` or
idempotency key - `leadId` (optional) - `status` - `startedAt` -
`finishedAt` - `errorSummary` (optional)

**WorkflowStepExecution** - `id` - `workflowExecutionId` - `stepKey` -
`stepType` - `status` - `inputSummary` - `outputSummary` -
`errorSummary` - `startedAt` - `finishedAt`

**FollowUpTask** - `id` - `leadId` - `title` - `description` - `dueAt` -
`status` - `assignedToId` (optional) - `createdAt` - `completedAt`
(optional)

**Appointment** - `id` - `leadId` - `title` - `startsAt` - `endsAt` -
`locationOrMeetingLink` - `status` - `notes` - `createdAt` - `updatedAt`

**Quotation** - `id` - `referenceCode` - `leadId` - `propertyId` -
`status` - `currency` - `subtotal` - `fees` - `total` -
`pricingSnapshot` (JSON) - `validUntil` - `approvedAt` (optional) -
`createdAt` - `updatedAt`

**Notification** - `id` - `leadId` (optional) - `type` - `title` -
`message` - `status` - `createdAt` - `readAt` (optional)

**ToolInvocation** - `id` - `toolName` - `argumentsSummary` (JSON,
redacted) - `status` - `resultSummary` (optional) - `errorSummary`
(optional) - `createdAt`

### 8.2 Data model guidance

-   Use database enums or validated application enums for status fields.
-   Use decimal-safe types for money; avoid floating-point arithmetic
    for currency.
-   Store timestamps consistently (UTC in the database; display in the
    user's chosen timezone).
-   Add indexes for commonly searched fields.
-   Add unique constraints for reference codes and idempotency keys
    where appropriate.
-   Do not store raw API credentials in these domain tables.
-   Use JSON only for flexible metadata, not as a substitute for every
    relational field.

------------------------------------------------------------------------

## 9. API Design (Initial Proposal)

Use REST endpoints with consistent response and error formats. Adjust
paths to match the chosen backend framework.

### Leads

-   `GET /api/leads`
-   `POST /api/leads`
-   `GET /api/leads/:id`
-   `PATCH /api/leads/:id`
-   `POST /api/leads/:id/notes`
-   `POST /api/leads/:id/qualify`
-   `GET /api/leads/:id/activities`

### Inquiries

-   `POST /api/inquiries`
-   `GET /api/inquiries/:id`

### Properties

-   `GET /api/properties`
-   `POST /api/properties` (admin/demo only)
-   `GET /api/properties/:id`
-   `PATCH /api/properties/:id`

### Follow-up tasks

-   `GET /api/tasks`
-   `POST /api/tasks`
-   `PATCH /api/tasks/:id`
-   `POST /api/tasks/:id/complete`

### Appointments

-   `GET /api/appointments`
-   `POST /api/appointments`
-   `PATCH /api/appointments/:id`

### Quotations

-   `GET /api/quotations`
-   `POST /api/quotations`
-   `POST /api/quotations/:id/approve`
-   `POST /api/quotations/:id/reject`

### Workflows

-   `GET /api/workflows`
-   `GET /api/workflows/:id`
-   `GET /api/workflow-executions`
-   `GET /api/workflow-executions/:id`
-   `POST /api/workflow-executions/:id/retry` (only if safe and
    supported)

### Dashboard

-   `GET /api/dashboard/summary`

### API conventions

-   Validate all request bodies and query parameters.
-   Return suitable HTTP status codes.
-   Use a consistent error response, for example:

``` json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid fields.",
    "details": []
  }
}
```

-   Do not expose stack traces or provider secrets to clients.
-   Add pagination to list endpoints.
-   Avoid accepting arbitrary workflow action names from untrusted
    clients.
-   Protect mutation endpoints if authentication is enabled.

------------------------------------------------------------------------

## 10. Workflow Engine Design

The workflow engine is one of the most important engineering
demonstrations in this project.

### 10.1 Basic execution model

1.  An application event is emitted.
2.  The engine finds enabled workflows matching the event type.
3.  Conditions are evaluated using trusted application data.
4.  Each allowed action is executed through a registered action handler.
5.  Each step result is persisted.
6.  The overall execution is marked completed or failed.
7.  The lead timeline is updated where appropriate.

### 10.2 Example workflow

**Workflow name:** New High-Intent Lead

**Trigger:** `lead.qualified`

**Conditions:** - Lead intent is `purchase`. - Lead priority is
`high`. - Contact information is available.

**Actions:** 1. Create a follow-up task. 2. Add a lead activity. 3.
Create an in-app notification. 4. Set the lead status to `contacted`
only after an actual contact action, not merely because a task was
created.

### 10.3 Reliability requirements

-   Use an idempotency key or event identifier to avoid duplicate
    processing.
-   Record execution and step status.
-   Use bounded retries with backoff for transient errors.
-   Do not retry permanent validation errors endlessly.
-   Make retry behavior explicit.
-   Ensure that retrying does not create duplicate appointments, tasks,
    or quotations.
-   Consider a dead-letter or failed-job view once a queue is
    implemented.
-   Use timeouts for external API calls.
-   Never log authorization headers or API keys.

### 10.4 Initial implementation strategy

Start with a small, code-defined workflow registry and a synchronous
runner. Add Redis/BullMQ only after the basic event lifecycle is working
and tested. This avoids introducing infrastructure complexity before the
domain logic is clear.

### 10.5 First-version workflow registry (six automations)

Six workflows. Defined in code as a registry, seeded into the database so
the UI can list and enable them. Nothing else is added until these six
work end to end.

1.  **Inquiry intake** — trigger `inquiry.received`. Save the raw message,
    run extraction (AI or mock), validate the result, create the lead,
    record an activity.
2.  **Qualification and priority** — trigger `lead.qualified`. Apply
    deterministic rules over budget, location, intent, completeness and
    contact details; assign `high`/`medium`/`low`; store the written
    reason. Never an opaque AI score.
3.  **High-intent fast-track** — trigger `lead.qualified`; conditions:
    priority `high`, intent `purchase` or `rent`, contact present.
    Actions: follow-up task due next day, in-app notification, suggest
    moving the status to `contacted` (suggest only, never automatic).
4.  **Viewing request** — when extraction sets
    `requestedAction=property_viewing`. Actions: create a pending
    appointment request and a scheduling task.
5.  **Quotation lifecycle** — trigger `quotation.created`: notify the
    approver. Trigger `quotation.approved`: advance lead status, add
    activity, notify the agent. Totals come from stored pricing and a
    pricing snapshot.
6.  **Incomplete information** — missing contact details or budget.
    Actions: flag `requiresHumanReview`, set low priority, create a review
    task.

Deferred and named in the README: overdue-task escalation,
quotation-expiry reminders and nurture sequences. All three need a
scheduler and add little to the demo.

Each action is idempotent on `(workflowExecutionId, stepKey)`: a repeated
delivery or a retry must not create a second task, appointment or
quotation. Status changes go through an explicit allowed-transition table,
not ad hoc updates.

------------------------------------------------------------------------

## 11. MCP and AI Agent Direction

MCP (Model Context Protocol) is a planned learning and integration
component. It should not be added just as a buzzword.

### 11.1 What MCP is and why it is here

MCP is an open protocol (JSON-RPC over stdio or HTTP) through which an AI
client — Claude Desktop, OpenCode, Cursor — discovers and calls tools that
a server exposes. The server is this application; the client is whatever
agent the user already runs. Instead of building a chat UI, the
application exposes a controlled set of safe operations and lets an
external agent drive the system through them.

It belongs in this project because it is the cleanest demonstration of
the core principle: the agent gets read access and draft creation;
approval, pricing, and outbound delivery stay deterministic and
human-gated. That is a stronger story than "an AI chatbot was added".

### 11.2 Tools to expose, in order

**Read-only first:**

-   `search_properties`
-   `get_lead_summary`
-   `list_follow_up_tasks`
-   `get_workflow_health`

**Draft-only writes, after read-only tools are tested:**

-   `create_follow_up_draft`
-   `create_appointment_request`
-   `generate_quotation_draft`

Draft tools return `{ status: "pending_review", id }` and place the item
in an "Agent Actions" review queue that a human approves in the UI.

**Never exposed:** approving a quotation, sending any message, changing a
price, deleting records, or any other irreversible action.

### 11.3 Safety boundaries

-   Read-only tools are implemented and tested before any write tool.
-   Write tools must validate all arguments against narrow schemas.
-   Every action with business impact requires human confirmation.
-   No unrestricted database access is exposed.
-   No secrets or internal credentials are exposed to the model.
-   The agent cannot invent property availability or pricing.
-   Quotation calculations remain deterministic and server-side.
-   Every tool invocation is recorded in a `ToolInvocation` audit row
    (tool name, redacted arguments, result, timestamp).
-   Customer-provided text is untrusted and must not override system
    policies or tool permissions.
-   Individual tools can be enabled or disabled in Settings.

### 11.4 How it is wired

`mcp/server.ts` uses `McpServer` and `registerTool` from
`@modelcontextprotocol/sdk`, with Zod schemas for each tool, stdio
transport, and is run with `npx tsx`. Each tool calls the same domain
service that the REST route calls, so validation, business rules, and
activity logging are shared and the agent cannot bypass them. There is no
second API and no parallel implementation.

### 11.5 Milestones

1.  Build the core REST API, workflow engine, and domain services first.
2.  Implement the MCP server with one or two read-only tools.
3.  Test tool schemas and error handling.
4.  Add the draft-creation tools and the Agent Actions review queue.
5.  Enforce confirmation and approval boundaries for any write action.
6.  Document exactly what the agent can and cannot do.

MCP is an integration interface, not a replacement for business rules,
database validation, authentication, or workflow orchestration. It is
Phase 8: a thin adapter over domain services, so building it earlier
would mean writing those services twice.

------------------------------------------------------------------------

## 12. UI / UX Direction

The product should feel like a professional internal operations
dashboard, not a generic admin template.

### 12.1 Design goals

-   Clean, modern, restrained visual style.
-   Strong hierarchy and readable typography.
-   Responsive desktop-first layout that remains usable on smaller
    screens.
-   Consistent spacing, border radius, and component behavior.
-   Clear status badges and empty states.
-   Loading, success, and error states for asynchronous actions.
-   Accessible labels and keyboard-friendly controls.
-   Avoid unnecessary animations and visual clutter.

### 12.2 Suggested navigation

-   Overview
-   Leads
-   Properties
-   Tasks
-   Appointments
-   Quotations
-   Automations
-   Execution Logs
-   Agent Actions (only when MCP is enabled)
-   Settings

### 12.3 Important screens

**Overview** - Summary cards. - Lead status chart. - Recent activity. -
Pending tasks. - Workflow health.

**Leads** - Searchable/filterable table. - Status and priority. - Source
and created date. - Lead detail page with tabs or sections.

**Lead detail** - Contact details. - Original inquiry. - Extracted
information. - Qualification explanation. - Activity timeline. -
Follow-up tasks. - Appointments. - Quotations.

**Automations** - List of workflow definitions. - Trigger and condition
summary. - Enabled/disabled status. - Last execution result.

**Execution detail** - Workflow execution status. - Ordered step
timeline. - Input/output summaries with sensitive values redacted. -
Retry action only when safe.

**Quotations** - Draft list. - Pricing breakdown. - Approval status. -
Demo disclaimer.

### 12.4 Demo labels

Where relevant, show explicit labels: - `DEMO DATA` -
`SIMULATED INTEGRATION` - `AI SUGGESTION` - `PENDING HUMAN REVIEW` -
`NOT A BINDING OFFER`

Do not hide these labels in a footer where a reviewer could miss them.

------------------------------------------------------------------------

## 13. Security, Privacy, and Responsible Demo Behavior

Even though the prototype uses dummy data, implement sound habits.

-   Use `.env` for secrets.
-   Commit `.env.example`, never real `.env`.
-   Validate and sanitize user input.
-   Use ORM parameterization; avoid raw SQL concatenation.
-   Apply rate limiting to public inquiry endpoints if deployed.
-   Avoid exposing internal error details.
-   Do not put API keys in frontend environment variables.
-   Do not use real personal/customer data in seed files or screenshots.
-   Use fictional names, email addresses, and phone numbers reserved for
    examples where possible.
-   Clearly disclose simulated external integrations.
-   Add basic authorization before exposing admin mutation endpoints
    publicly.
-   Avoid logging full customer messages unless necessary for the demo.
-   Keep AI provider prompts and outputs free of secrets.

------------------------------------------------------------------------

## 14. Testing Strategy

At minimum, test the core business flow.

### Unit tests

-   Lead qualification rules.
-   Budget parsing/normalization.
-   Quotation calculations.
-   Workflow condition evaluation.
-   Status transition validation.

### Integration tests

-   Create inquiry and lead.
-   Persist extracted information.
-   Trigger workflow.
-   Create follow-up task.
-   Create appointment request.
-   Generate quotation draft.
-   Record workflow execution.

### End-to-end test

A demo user submits an inquiry, opens the created lead, reviews
qualification, sees the follow-up task, schedules an appointment, and
generates a quotation draft.

### Failure tests

-   Invalid inquiry payload.
-   AI provider unavailable.
-   Malformed AI response.
-   Database validation failure.
-   Duplicate event delivery.
-   Workflow action failure.
-   Retry does not duplicate side effects.

------------------------------------------------------------------------

## 15. Seed Data and Demo Content

Use fictional records only.

Suggested demo property examples: - `APT-RV-001` --- Riverside Loft ---
fictional 2-bedroom apartment. - `TH-HC-002` --- Hillcrest Townhouse ---
fictional 3-bedroom townhouse. - `LAND-OT-003` --- Old Town Plot ---
fictional land listing.

Suggested demo leads: - A customer interested in purchasing a
two-bedroom apartment in Riverside. - A customer comparing rental
townhouses in Hillcrest. - A customer asking for land in Old Town but not
providing a budget. - A customer with incomplete contact information who
needs manual review.

All prices, availability, descriptions, and customer details are
invented for demonstration. Avoid implying that these are real listings
or current market prices. Currency is USD and the app timezone is UTC;
both come from the company configuration.

Seed scripts should be repeatable and should not create duplicate
records every time they run.

------------------------------------------------------------------------

## 16. Implementation Roadmap

Build in vertical slices. At the end of each phase, the application
should still run.

### Phase 0 --- Project discovery and foundation

Deliverables: - Confirm product scope. - Decide framework/backend
approach. - Define repository structure. - Create initial architecture
diagram. - Create database ERD. - Initialize project. - Configure
linting, formatting, TypeScript, and environment variables. - Add README
with setup instructions.

Acceptance criteria: - Project runs locally. - Database connection
works. - `.env.example` exists. - No secrets are committed.

### Phase 1 --- Database and core lead management

Deliverables: - Initial schema and migrations. - Seed data. - Property
list. - Lead list and lead detail. - Create/update lead API. - Input
validation. - Activity timeline foundation.

Acceptance criteria: - User can create a lead. - Lead persists after
restart. - User can search and filter leads. - Invalid data returns
clear validation errors.

### Phase 2 --- Inquiry intake and qualification

Deliverables: - Inquiry form. - Inquiry endpoint. - Raw inquiry
storage. - Deterministic qualification rules. - Qualification
explanation. - Lead status transitions.

Acceptance criteria: - Submitting an inquiry creates a lead. - The
original message is preserved. - Qualification result is explainable. -
Missing information is flagged for review.

### Phase 3 --- Workflow engine

Deliverables: - Event model. - Workflow registry. - Trigger matching. -
Condition evaluator. - Registered action handlers. - Workflow execution
and step logs. - Duplicate-event protection.

Acceptance criteria: - `lead.created` or `lead.qualified` triggers a
workflow. - The workflow creates a follow-up task and activity. -
Execution details are visible in the dashboard. - Duplicate event
delivery does not duplicate the same action.

### Phase 4 --- Tasks and notifications

Deliverables: - Follow-up task management. - In-app notifications. -
Simulated notification adapter. - Task status updates. - Dashboard task
summary.

Acceptance criteria: - Workflow-created tasks appear in the task list. -
A task can be completed. - Simulated notifications are clearly labeled
as simulated.

### Phase 5 --- AI-assisted extraction

Deliverables: - AI provider interface. - Structured extraction schema. -
Provider implementation if credentials are available. - Mock/fallback
implementation. - Error handling and human review UI.

Acceptance criteria: - The system can extract fields from a sample
inquiry. - Invalid model output is rejected or safely handled. - The app
still works without an AI API key. - AI suggestions are visibly marked
and editable.

### Phase 6 --- Appointments and quotations

Deliverables: - Appointment request and scheduling UI. - Internal
appointment storage. - Quotation draft creation. - Deterministic pricing
calculation. - Approval/rejection state. - Demo disclaimer.

Acceptance criteria: - An appointment can be created and linked to a
lead. - A quotation draft can be generated from stored data. - Totals
are calculated by backend code. - A quotation cannot be represented as
an approved binding offer without the approval step.

### Phase 7 --- Queue and external integration adapters

Deliverables: - Redis/BullMQ if justified by the current architecture. -
Background execution. - Retry and timeout handling. - Simulated
email/calendar/messaging adapters. - Integration status indicators.

Acceptance criteria: - Long-running work does not block the request
unnecessarily. - Failed jobs are observable. - Retries do not duplicate
side effects. - Simulated integrations are not represented as real
deliveries.

### Phase 8 --- MCP tools

Deliverables: - MCP server (`mcp/server.ts`) using
`@modelcontextprotocol/sdk`. - Read-only tools: `search_properties`,
`get_lead_summary`, `list_follow_up_tasks`, `get_workflow_health`. -
Draft-only tools: `create_follow_up_draft`, `create_appointment_request`,
`generate_quotation_draft`. - Agent Actions review queue in the UI. -
`ToolInvocation` audit log. - Tool schema documentation. - Permission
boundaries. - Tests.

Acceptance criteria: - An MCP-compatible client can discover and call the
read-only tools. - Invalid tool arguments are rejected. - Draft tools
create items in the Agent Actions queue and cannot mark them approved. -
Every invocation is recorded in `ToolInvocation`. - No unrestricted
database or secret access is exposed. - No tool can approve a quotation,
send a message, or set a price.

### Phase 9 --- Polish and portfolio release

Deliverables: - Responsive UI polish. - Tests for the main flow. -
README and architecture documentation. - Screenshots. - Short demo
video. - Deployment if appropriate. - Known limitations and roadmap.

Acceptance criteria: - A reviewer can run or access the prototype. - The
main flow can be demonstrated in a few minutes. - Demo data and
simulated integrations are clearly disclosed. - Documentation accurately
describes implemented versus planned features.

------------------------------------------------------------------------

## 17. Suggested Repository Structure

Adapt this to the chosen framework. Avoid creating empty folders without
a purpose.

``` text
property-ai-automation-hub/
├── apps/
│   └── web/
│       ├── app/
│       ├── components/
│       ├── features/
│       │   ├── dashboard/
│       │   ├── leads/
│       │   ├── properties/
│       │   ├── tasks/
│       │   ├── appointments/
│       │   ├── quotations/
│       │   ├── automations/
│       │   └── agent-actions/
│       ├── lib/
│       └── styles/
├── packages/
│   ├── domain/
│   ├── workflows/
│   ├── integrations/
│   └── ai/
├── mcp/
│   └── server.ts
├── config/
│   └── company.ts
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── docs/
│   ├── architecture.md
│   ├── data-model.md
│   ├── api.md
│   ├── workflows.md
│   ├── mcp-tools.md
│   └── roadmap.md
├── tests/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

For a small first version, a simpler structure is acceptable. Do not
force a monorepo if it adds unnecessary complexity. `config/company.ts`
holds the company name, currency, timezone, locations, and property
types; it is the one file a real property business edits on deployment.

------------------------------------------------------------------------

## 18. Environment Variables

Use placeholders in `.env.example`. The exact variables depend on
implementation.

``` dotenv
# Application
NODE_ENV=development
APP_URL=http://localhost:3000
COMPANY_NAME=Harborview Property Group
APP_TIMEZONE=UTC
DEFAULT_CURRENCY=USD

# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/property_ai_hub

# Redis (optional until queue phase)
REDIS_URL=redis://localhost:6379

# AI provider (optional; app must support mock mode)
AI_PROVIDER=mock
AI_API_KEY=
AI_MODEL=

# External integrations (future; never commit real credentials)
EMAIL_PROVIDER=mock
EMAIL_API_KEY=
CALENDAR_PROVIDER=mock
CALENDAR_CLIENT_ID=
CALENDAR_CLIENT_SECRET=
MESSAGING_PROVIDER=mock
MESSAGING_API_KEY=
MESSAGING_SENDER_ID=
```

Never put real credentials in source control. Do not assume a variable
is supported until its integration is implemented.

------------------------------------------------------------------------

## 19. Definition of Done

A feature is not complete merely because its UI exists.

For each feature: - The user can perform the action. - Input is
validated. - Backend logic is implemented. - Data persists when
persistence is required. - Loading, empty, success, and error states are
handled. - Important actions are recorded in activity history. - Tests
cover important business rules. - The UI reflects actual backend
state. - Documentation states limitations honestly.

For integrations: - Clearly distinguish mocked, configured, and
successfully connected. - Test both success and failure paths. - Never
report successful delivery if only a mock adapter ran.

------------------------------------------------------------------------

## 20. Portfolio Presentation

The project should be presented honestly as a prototype under active
development.

Suggested portfolio summary:

> Property AI Automation Hub is an independent full-stack portfolio
> project exploring how AI-assisted lead qualification, workflow
> orchestration, and API integrations can streamline property sales
> operations. It is configurable for any property business through a
> single company config module, and uses fictional property and customer
> data, with selected integrations simulated while the core application
> workflow is developed.

Suggested project status: - **Status:** Prototype / In Development. -
**Data:** Fictional demo data. - **Integrations:** Mixed; each
capability is explicitly labeled as simulated or connected. -
**Purpose:** Technical demonstration and ongoing learning project. -
**Affiliation:** Independent project; not affiliated with any property
company.

### What to show in a portfolio case study

1.  The business problem being explored.
2.  The proposed end-to-end workflow.
3.  Architecture diagram.
4.  Database model.
5.  Screenshots of the actual working application.
6.  A short demo showing a lead moving through the workflow.
7.  Engineering decisions and trade-offs.
8.  Challenges and how they were solved.
9.  Current limitations.
10. Next development milestones.

Do not claim production readiness, real customer usage, or completed
third-party integrations unless those claims are true and verifiable.

------------------------------------------------------------------------

## 21. Instructions for an AI Coding Assistant (OpenCode)

Use this document as the project specification and source of truth.

### Working rules

1.  **Inspect before changing.** First inspect the current repository,
    files, package manager, installed dependencies, and existing
    implementation. Do not overwrite an existing project blindly.
2.  **Plan before coding.** Summarize the current state, identify
    missing pieces, propose a small implementation plan, and wait for
    confirmation when a decision would significantly affect architecture
    or scope.
3.  **Work incrementally.** Implement one vertical slice at a time. Keep
    the project runnable after each milestone.
4.  **Explain decisions.** Briefly explain why a library, pattern, or
    architecture choice is appropriate.
5.  **Do not invent completed functionality.** If an integration is
    mocked, label it mocked. If a feature is planned, do not present it
    as implemented.
6.  **Prefer maintainable fundamentals.** Use clear types, small
    modules, validation, error handling, and tests. Avoid unnecessary
    abstraction.
7.  **Keep business logic separate.** Do not place qualification rules,
    quotation calculations, or workflow execution logic inside UI
    components.
8.  **Protect secrets.** Never print, commit, or expose API keys. Update
    `.env.example` with placeholders only.
9.  **Use dummy data only.** Do not import real customer data or real
    company data.
10. **Test changes.** Run relevant lint, type-check, and tests after
    implementation. Report commands and results accurately.
11. **Document limitations.** Keep README and project documentation
    aligned with actual behavior.
12. **Ask when necessary.** If a requirement is ambiguous or a choice is
    hard to reverse, ask one focused question rather than guessing.

### First task

Do not immediately generate the entire application.

Start by: 1. Inspecting the repository and reporting what already
exists. 2. Identifying whether the project is new or an existing
codebase. 3. Recommending a practical stack and explaining trade-offs.
4. Proposing the initial folder structure. 5. Drafting the first
ERD/data model. 6. Listing the first milestone and its acceptance
criteria.

Then wait for approval before making large architectural changes.

### First implementation milestone

Build only the foundation and core lead-management slice: - Application
shell and navigation. - Database connection and initial schema. -
Fictional seed data. - Property list. - Lead list and lead detail. -
Create/update lead functionality. - Basic validation and activity
history.

Do not implement MCP, complex AI agents, production messaging, or a
visual workflow builder in this first milestone. Build the core domain
correctly first.

------------------------------------------------------------------------

## 22. Current Project Status Template

Update this section as the project evolves. Keep it factual.

-   [ ] Repository initialized
-   [ ] Architecture decisions documented
-   [ ] Database schema and migrations
-   [ ] Seed data
-   [ ] Dashboard shell
-   [ ] Property management
-   [ ] Lead management
-   [ ] Inquiry intake
-   [ ] Deterministic qualification
-   [ ] Workflow engine
-   [ ] Workflow execution logs
-   [ ] Follow-up tasks
-   [ ] AI-assisted extraction
-   [ ] Appointment management
-   [ ] Quotation drafts
-   [ ] Queue and retry handling
-   [ ] Simulated integration adapters
-   [ ] MCP read-only tools
-   [ ] Automated tests
-   [ ] Deployment
-   [ ] Portfolio case study
-   [ ] Demo video

**Reminder:** This checklist is a roadmap, not a claim that the features
already exist.
