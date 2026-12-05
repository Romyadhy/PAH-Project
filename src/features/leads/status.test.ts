import { describe, expect, it } from "vitest";
import { canTransition, getAllowedTransitions } from "./status";

describe("lead status transitions", () => {
  it("allows new → contacted", () => {
    expect(canTransition("new", "contacted")).toBe(true);
  });

  it("allows contacted → appointment_pending", () => {
    expect(canTransition("contacted", "appointment_pending")).toBe(true);
  });

  it("rejects won → new", () => {
    expect(canTransition("won", "new")).toBe(false);
  });

  it("returns no transitions from a terminal status", () => {
    expect(getAllowedTransitions("lost")).toEqual([]);
  });
});
