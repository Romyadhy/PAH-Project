import { describe, expect, it } from "vitest";
import {
  createLeadSchema,
  extractedDataSchema,
  listLeadsQuerySchema,
  updateLeadSchema,
} from "./schemas";

describe("createLeadSchema", () => {
  it("accepts a lead with only an email", () => {
    expect(
      createLeadSchema.safeParse({ name: "Maya Chen", email: "maya@example.com" }).success,
    ).toBe(true);
  });

  it("accepts a lead with only a phone", () => {
    expect(createLeadSchema.safeParse({ name: "Sam Rivera", phone: "+1 555 0100" }).success).toBe(
      true,
    );
  });

  it("rejects a lead with no email and no phone", () => {
    expect(createLeadSchema.safeParse({ name: "No Contact" }).success).toBe(false);
  });

  it("rejects a budget minimum above the maximum", () => {
    expect(
      createLeadSchema.safeParse({
        name: "Budget Buyer",
        email: "buyer@example.com",
        budgetMin: 500000,
        budgetMax: 400000,
      }).success,
    ).toBe(false);
  });

  it("treats blank strings as missing", () => {
    const parsed = createLeadSchema.parse({
      name: "Maya Chen",
      email: "maya@example.com",
      phone: "   ",
    });
    expect(parsed.phone).toBeUndefined();
  });
});

describe("money fields", () => {
  it.each([
    ["", undefined],
    ["   ", undefined],
    ["0", "0"],
    [0, "0"],
    ["450000", "450000"],
    [450000.5, "450000.5"],
    ["450000.50", "450000.50"],
    [undefined, undefined],
  ])("normalizes budget %j to %j", (input, expected) => {
    const parsed = createLeadSchema.parse({
      name: "Maya Chen",
      email: "maya@example.com",
      budgetMin: input,
    });
    expect(parsed.budgetMin).toBe(expected);
  });

  it("rejects negative and non-numeric budgets", () => {
    for (const budgetMin of ["-1", "abc"]) {
      expect(
        createLeadSchema.safeParse({ name: "Maya Chen", email: "maya@example.com", budgetMin })
          .success,
      ).toBe(false);
    }
  });

  it("keeps a blank budget undefined rather than zero", () => {
    const parsed = createLeadSchema.parse({
      name: "Maya Chen",
      email: "maya@example.com",
      budgetMin: "   ",
    });
    expect(parsed.budgetMin).toBeUndefined();
  });
});

describe("updateLeadSchema", () => {
  it("leaves omitted fields absent", () => {
    expect(updateLeadSchema.parse({})).toEqual({});
  });

  it("keeps an explicit null as a clear instruction", () => {
    const parsed = updateLeadSchema.parse({ email: null, budgetMax: null });
    expect(parsed.email).toBeNull();
    expect(parsed.budgetMax).toBeNull();
  });

  it("treats blank strings as omitted", () => {
    const parsed = updateLeadSchema.parse({ phone: "   ", budgetMin: "" });
    expect(parsed.phone).toBeUndefined();
    expect(parsed.budgetMin).toBeUndefined();
  });

  it("normalizes a numeric budget to a string", () => {
    expect(updateLeadSchema.parse({ budgetMin: 450000.5 }).budgetMin).toBe("450000.5");
  });
});

describe("listLeadsQuerySchema", () => {
  it("applies safe pagination defaults", () => {
    expect(listLeadsQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 20 });
  });

  it("rejects a page size above 50", () => {
    expect(listLeadsQuerySchema.safeParse({ pageSize: "500" }).success).toBe(false);
  });
});

describe("extractedDataSchema", () => {
  it("keeps known fields and strips unknown ones", () => {
    const parsed = extractedDataSchema.parse({
      intent: "purchase",
      budget: { min: null, max: 450000, currency: "USD" },
      requiresHumanReview: true,
      bogus: "value",
    });
    expect(parsed.requiresHumanReview).toBe(true);
    expect(parsed.budget?.max).toBe("450000");
    expect("bogus" in parsed).toBe(false);
  });
});
