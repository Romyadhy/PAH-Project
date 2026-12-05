import { z } from "zod";

const isValidTimeZone = (timeZone: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
};

const companyConfigSchema = z.object({
  name: z.string().trim().min(1),
  currency: z.string().regex(/^[A-Z]{3}$/),
  timezone: z.string().refine(isValidTimeZone, "Unknown IANA timezone"),
  locations: z.array(z.string().min(1)).min(1),
  propertyTypes: z.array(z.string().min(1)).min(1),
});

export type CompanyConfig = z.infer<typeof companyConfigSchema>;

export const defaultCompanyConfig: CompanyConfig = {
  name: "Harborview Property Group",
  currency: "USD",
  timezone: "UTC",
  locations: ["Riverside", "Hillcrest", "Old Town"],
  propertyTypes: ["apartment", "townhouse", "land"],
};

// Partial because Next's ProcessEnv extension requires NODE_ENV, which callers don't supply.
export function loadCompanyConfig(env: Partial<NodeJS.ProcessEnv> = process.env): CompanyConfig {
  return companyConfigSchema.parse({
    name: env.COMPANY_NAME || defaultCompanyConfig.name,
    currency: env.DEFAULT_CURRENCY || defaultCompanyConfig.currency,
    timezone: env.APP_TIMEZONE || defaultCompanyConfig.timezone,
    locations: defaultCompanyConfig.locations,
    propertyTypes: defaultCompanyConfig.propertyTypes,
  });
}

export const company = loadCompanyConfig();
