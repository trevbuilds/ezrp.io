/**
 * The tools a project can connect to. Adding one means a new entry here, a
 * function in oauth.server.ts that lists its sites, and a file like
 * jira.server.ts for what it can do. Holds no secrets, so pages can import it.
 */

export type OAuthConfig = {
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string[];
  /** Extra parameters the provider wants on the authorise link. */
  params: Record<string, string>;
  clientIdEnv: string;
  clientSecretEnv: string;
  /** The token address takes a form, and wants the scopes again. Atlassian takes JSON. */
  tokenForm?: true;
};

export type Provider = {
  id: string;
  name: string;
  /** One plain sentence on what it does, or will do. */
  does: string;
  /** What one connection is. "site" when left out. */
  unit?: string;
} & ({ status: "live"; oauth: OAuthConfig } | { status: "planned" });

export type LiveProvider = Extract<Provider, { status: "live" }>;

/** Jira and Confluence are two sets of permissions on one Atlassian app. */
const ATLASSIAN = {
  authorizeUrl: "https://auth.atlassian.com/authorize",
  tokenUrl: "https://auth.atlassian.com/oauth/token",
  params: { audience: "api.atlassian.com", prompt: "consent", response_type: "code" },
  clientIdEnv: "ATLASSIAN_CLIENT_ID",
  clientSecretEnv: "ATLASSIAN_CLIENT_SECRET",
};

export const PROVIDERS: Provider[] = [
  {
    id: "jira",
    name: "Jira",
    does: "Sends the plan's tasks to a Jira Cloud project as issues, and updates them when you send again.",
    status: "live",
    oauth: {
      ...ATLASSIAN,
      scopes: ["read:jira-work", "write:jira-work", "read:jira-user", "offline_access"],
    },
  },
  {
    id: "confluence",
    name: "Confluence",
    does: "Publishes the scope statement as a page in a space you pick, and updates that page when you publish again.",
    status: "live",
    oauth: {
      ...ATLASSIAN,
      // Page and space calls only take these newer scopes. The older ones, such
      // as write:confluence-content, are refused.
      scopes: [
        "read:space:confluence",
        "read:page:confluence",
        "write:page:confluence",
        "read:confluence-user",
        "offline_access",
      ],
    },
  },
  {
    id: "microsoft",
    name: "Microsoft 365",
    does: "Brings files from OneDrive and SharePoint into Map, and saves the project pack to a folder you pick. Needs a work or school account, and your organisation's Microsoft admin may have to approve it first.",
    unit: "account",
    status: "live",
    oauth: {
      // "organizations" is work and school accounts. Personal accounts have no
      // SharePoint sites or organisation, so Graph refuses half of what we ask.
      authorizeUrl: "https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize",
      tokenUrl: "https://login.microsoftonline.com/organizations/oauth2/v2.0/token",
      // Not prompt=consent: that stops people whose admin has already approved the app.
      params: { response_type: "code", response_mode: "query", prompt: "select_account" },
      scopes: ["offline_access", "User.Read", "Files.ReadWrite.All", "Sites.Read.All"],
      clientIdEnv: "MICROSOFT_CLIENT_ID",
      clientSecretEnv: "MICROSOFT_CLIENT_SECRET",
      tokenForm: true,
    },
  },
  {
    id: "miro",
    name: "Miro",
    does: "Will read a board into a map and place finished maps on a board.",
    status: "planned",
  },
  {
    id: "google",
    name: "Google Drive",
    does: "Will read files from a Drive folder you pick and save downloads back to it.",
    status: "planned",
  },
];

type Env = Record<string, string | undefined>;

export const liveProvider = (id: string): LiveProvider | null =>
  PROVIDERS.find((p): p is LiveProvider => p.id === id && p.status === "live") ?? null;

/** The other live providers that sign in through the same app as this one. */
export const sharingApp = (provider: LiveProvider): LiveProvider[] =>
  PROVIDERS.filter(
    (p): p is LiveProvider =>
      p.status === "live" &&
      p.id !== provider.id &&
      p.oauth.clientIdEnv === provider.oauth.clientIdEnv,
  );

/** Server only: true when the provider's keys and the token secret are all set. */
export function configured(provider: Provider, env: Env = process.env): boolean {
  return (
    provider.status === "live" &&
    !!env[provider.oauth.clientIdEnv]?.trim() &&
    !!env[provider.oauth.clientSecretEnv]?.trim() &&
    !!env["CONNECTOR_SECRET"]?.trim()
  );
}

export type ProviderState = "ready" | "off" | "planned";

export const providerState = (p: Provider, env: Env = process.env): ProviderState =>
  p.status === "planned" ? "planned" : configured(p, env) ? "ready" : "off";

/** A connected site as a page sees it. Never holds a token. */
export type ConnectionView = {
  id: string;
  provider: string;
  siteName: string;
  siteUrl: string;
  accountLabel: string | null;
  connectedAt: string;
  needsReconnect: boolean;
};

/** What each `connect_error` code means to the person reading it. */
export const CONNECT_ERRORS: Record<string, string> = {
  denied: "Access wasn't approved, so nothing was connected.",
  expired:
    "That connection attempt timed out, or was started in another browser. Press Connect again.",
  exchange: "The sign-in didn't complete. Try again in a minute.",
  no_site: "That account has no site for that tool, or access to it wasn't approved.",
  setup: "Connections aren't switched on for this site yet.",
  save: "We couldn't save the connection. Try again in a minute.",
};
