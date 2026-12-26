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
};

export type Provider = {
  id: string;
  name: string;
  /** One plain sentence on what it does, or will do. */
  does: string;
} & ({ status: "live"; oauth: OAuthConfig } | { status: "planned" });

export type LiveProvider = Extract<Provider, { status: "live" }>;

export const PROVIDERS: Provider[] = [
  {
    id: "jira",
    name: "Jira",
    does: "Sends the plan's tasks to a Jira Cloud project as issues, and updates them when you send again.",
    status: "live",
    oauth: {
      authorizeUrl: "https://auth.atlassian.com/authorize",
      tokenUrl: "https://auth.atlassian.com/oauth/token",
      scopes: ["read:jira-work", "write:jira-work", "read:jira-user", "offline_access"],
      params: { audience: "api.atlassian.com", prompt: "consent", response_type: "code" },
      clientIdEnv: "ATLASSIAN_CLIENT_ID",
      clientSecretEnv: "ATLASSIAN_CLIENT_SECRET",
    },
  },
  {
    id: "confluence",
    name: "Confluence",
    does: "Will publish the scope statement and registers as pages in a space you pick.",
    status: "planned",
  },
  {
    id: "microsoft",
    name: "Microsoft 365",
    does: "Will read notes and transcripts from SharePoint, OneDrive and Teams, and save files back.",
    status: "planned",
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
  no_site: "That account has no Jira site to connect, or access to it wasn't approved.",
  setup: "Connections aren't switched on for this site yet.",
  save: "We couldn't save the connection. Try again in a minute.",
};
