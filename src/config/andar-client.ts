import type { ClientProfile } from "@/domain/client-profile";
import type { RuleConfig } from "@/domain/validation";

export const defaultClientRules = {
  images: {
    min: 3,
    max: 5,
    requireGoogleDrive: true,
    requirePublic: true,
    requireAlt: true,
    allowLocalMedia: true,
  },
  productLinks: {
    min: 3,
    max: 8,
  },
  metaTitle: {
    minLength: 30,
    maxLength: 60,
  },
  metaDescription: {
    minLength: 120,
    maxLength: 160,
  },
} as const;

export const andarClient: ClientProfile = {
  id: "andar",
  name: "Andar",
  domain: "www.andar.com",
  cms: "wordpress",
  rules: { ...defaultClientRules },
};

export function toRuleConfig(client: ClientProfile): RuleConfig {
  return {
    ...client.rules,
    clientDomain: client.domain,
  };
}
