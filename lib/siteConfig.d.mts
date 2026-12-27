export declare const DEFAULT_SITE_URL: string;
export declare const SITE_NAME: string;
export declare const AUTHOR: {
  readonly name: string;
  readonly email: string;
  readonly website: string;
  readonly websiteLabel: string;
};
export declare const OTHER_MAPS: readonly {
  readonly name: string;
  readonly url: string;
  readonly description: string;
  readonly accentColor: string;
}[];
export declare function resolveSiteUrl(env?: Record<string, string | undefined>): string;
