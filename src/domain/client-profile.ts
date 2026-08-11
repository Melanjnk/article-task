export interface ClientRuleConfig {
  images: {
    min: number;
    max: number;
    requireGoogleDrive: boolean;
    requirePublic: boolean;
    requireAlt: boolean;
    allowLocalMedia: boolean;
  };
  productLinks: {
    min: number;
    max: number;
  };
  metaTitle: {
    minLength: number;
    maxLength: number;
  };
  metaDescription: {
    minLength: number;
    maxLength: number;
  };
}

export interface ClientProfile {
  id: string;
  name: string;
  domain: string;
  cms: "wordpress" | "shopify";
  rules: ClientRuleConfig;
}
