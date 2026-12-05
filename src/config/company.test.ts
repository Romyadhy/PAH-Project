import { describe, expect, it } from "vitest";
import { loadCompanyConfig } from "./company";

describe("loadCompanyConfig", () => {
  it("uses the fictional Harborview defaults", () => {
    const config = loadCompanyConfig({});
    expect(config.name).toBe("Harborview Property Group");
    expect(config.currency).toBe("USD");
    expect(config.timezone).toBe("UTC");
    expect(config.locations).toEqual(["Riverside", "Hillcrest", "Old Town"]);
    expect(config.propertyTypes).toEqual(["apartment", "townhouse", "land"]);
  });

  it("reads environment overrides", () => {
    const config = loadCompanyConfig({
      COMPANY_NAME: "Acme Homes",
      DEFAULT_CURRENCY: "EUR",
      APP_TIMEZONE: "Europe/Berlin",
    });
    expect(config.name).toBe("Acme Homes");
    expect(config.currency).toBe("EUR");
    expect(config.timezone).toBe("Europe/Berlin");
  });

  it("rejects a non-ISO currency code", () => {
    expect(() => loadCompanyConfig({ DEFAULT_CURRENCY: "usd" })).toThrow();
  });

  it("rejects an unknown timezone", () => {
    expect(() => loadCompanyConfig({ APP_TIMEZONE: "Mars/Olympus" })).toThrow();
  });
});
