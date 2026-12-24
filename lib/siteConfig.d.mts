export declare const DEFAULT_SITE_URL: string;
export declare const SITE_NAME: string;
export declare const AUTHOR: {
  readonly name: string;
  readonly email: string;
  readonly website: string;
  readonly websiteLabel: string;
};
export declare function resolveSiteUrl(env?: Record<string, string | undefined>): string;
