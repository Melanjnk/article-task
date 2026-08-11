export type ValidationStatus = "pass" | "warning" | "error";

export interface ValidationResult {
  ruleId: string;
  status: ValidationStatus;
  title: string;
  message: string;
  location?: string;
}

export interface RuleConfig {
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
  clientDomain: string;
}

export interface ArticleRule {
  id: string;
  check(article: import("./article").Article, config: RuleConfig): ValidationResult[];
}

export interface QaSummary {
  score: number;
  errorCount: number;
  warningCount: number;
  passCount: number;
  canPublish: boolean;
  results: ValidationResult[];
}
