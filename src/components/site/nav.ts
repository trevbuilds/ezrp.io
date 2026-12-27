import {
  BookOpen,
  Building2,
  FileSearch,
  Flag,
  Gauge,
  GitCompareArrows,
  GraduationCap,
  Handshake,
  Route,
  Scale,
  Send,
  Workflow,
  type LucideIcon,
} from "lucide-react";

import { jobs, type JobId } from "@/content/jobs";
import { groupById } from "@/content/product";

/**
 * The website's menus. Each opens a wide panel: a first column of items with
 * icon tiles, plainer columns beside it, a card that leads into the product
 * and one line along the foot. The header and the footer both read this.
 */

export type NavItem = {
  label: string;
  to: string;
  hash?: string;
  note?: string;
  icon?: LucideIcon;
  job?: JobId;
};

export type NavColumn = { title: string; items: NavItem[] };

export type NavMenu = {
  id: string;
  label: string;
  /** Paths that light the menu up. */
  under: string[];
  columns: NavColumn[];
  card: { job: JobId; title: string; note: string; to: string; hash?: string; go: string };
  foot: { label: string; to: string };
};

const JOB_ICON: Record<JobId, LucideIcon> = {
  map: Workflow,
  scope: FileSearch,
  choose: Scale,
  plan: Flag,
  change: GitCompareArrows,
  benefits: Gauge,
};

/** A link to one group on the product page. */
const part = (id: string, label?: string): NavItem => ({
  label: label ?? groupById.get(id)?.label ?? id,
  to: "/product",
  hash: id,
});

export const MENUS: NavMenu[] = [
  {
    id: "product",
    label: "Product",
    under: ["/product", "/demo"],
    columns: [
      {
        title: "Featured",
        items: [
          {
            label: "Process maps",
            note: "Swimlanes with a source for every step",
            to: "/product",
            hash: "maps",
            icon: Workflow,
            job: "map",
          },
          {
            label: "Scope",
            note: "Fit, gaps and integrations",
            to: "/product",
            hash: "scope",
            icon: FileSearch,
            job: "scope",
          },
          {
            label: "Selection pack",
            note: "Requirements, tender, demo scripts",
            to: "/product",
            hash: "select",
            icon: Scale,
            job: "choose",
          },
          {
            label: "Programme plan",
            note: "Five gates, tasks and status",
            to: "/product",
            hash: "plan",
            icon: Flag,
            job: "plan",
          },
        ],
      },
      {
        title: "Platform",
        items: [
          part("reads"),
          part("change", "Change control and versions"),
          part("change", "Watched places and impact"),
          part("share", "Exports"),
          part("share", "Connections"),
          { label: "Security and privacy", to: "/disclaimer" },
        ],
      },
      {
        title: "What it makes",
        items: [
          part("maps", "Process maps"),
          part("maps", "Service blueprints"),
          part("select", "Requirements register"),
          part("select", "Tender request"),
          part("plan", "Status report"),
          part("plan", "Deliverable templates"),
          part("benefits", "Benefits register"),
        ],
      },
    ],
    card: {
      job: "map",
      title: "See it work",
      note: "Watch one set of workshop notes become a map, a scope and a plan.",
      to: "/demo",
      go: "How it works",
    },
    foot: { label: "Everything ezrp does", to: "/product" },
  },
  {
    id: "uses",
    label: "Use cases",
    under: ["/use-cases", "/examples"],
    columns: [
      {
        title: "Featured",
        items: jobs.slice(0, 3).map((j) => ({
          label: j.name,
          note: j.note,
          to: `/use-cases/${j.slug}`,
          icon: JOB_ICON[j.id],
          job: j.id,
        })),
      },
      {
        title: "Through the programme",
        items: jobs.slice(3).map((j) => ({ label: j.name, to: `/use-cases/${j.slug}` })),
      },
      {
        title: "Also",
        items: [
          part("select", "Answer a buyer's request"),
          part("change", "Assess new material"),
          part("maps", "Service blueprints"),
          part("scope", "Compare scenarios"),
          { label: "Start from your industry", to: "/start" },
        ],
      },
    ],
    card: {
      job: "choose",
      title: "Examples you can open",
      note: "Finished maps, a scope, a selection pack and a plan. No sign-in.",
      to: "/examples",
      go: "Open the examples",
    },
    foot: { label: "All six jobs, one project", to: "/product" },
  },
  {
    id: "solutions",
    label: "Solutions",
    under: ["/consultants"],
    columns: [
      {
        title: "By who you are",
        items: [
          {
            label: "Client teams",
            note: "A scope the whole organisation recognises",
            to: "/use-cases/erp-scope",
            icon: Building2,
            job: "scope",
          },
          {
            label: "Consultants and partners",
            note: "Your method, your name on the exports",
            to: "/consultants",
            icon: Handshake,
            job: "plan",
          },
          {
            label: "Vendors",
            note: "Answer a buyer's request from your own files",
            to: "/product",
            hash: "select",
            icon: Send,
            job: "choose",
          },
        ],
      },
      {
        title: "By area",
        items: [
          { label: "Finance", to: "/pillars/financial-accounting" },
          { label: "People and payroll", to: "/pillars/human-capital-management" },
          { label: "Projects and portfolio", to: "/pillars/project-management" },
          { label: "Customers", to: "/pillars/customer-relationship-management" },
          { label: "Assets", to: "/pillars/enterprise-asset-management" },
          { label: "Supply chain", to: "/pillars/supply-chain-management" },
        ],
      },
      {
        title: "By stage",
        items: [
          { label: "Before the business case", to: "/use-cases/process-mapping" },
          { label: "Going to market", to: "/use-cases/erp-selection" },
          { label: "In delivery", to: "/use-cases/change-control" },
          { label: "After go-live", to: "/use-cases/benefits" },
          { label: "The five gates", to: "/framework" },
        ],
      },
    ],
    card: {
      job: "plan",
      title: "For consultants",
      note: "Hand over maps, a scope and a plan under your own firm's name.",
      to: "/consultants",
      go: "For consultants and partners",
    },
    foot: { label: "Start from your industry", to: "/start" },
  },
  {
    id: "library",
    label: "Library",
    under: ["/guides", "/pillars", "/locales", "/explore", "/start", "/framework"],
    columns: [
      {
        title: "Learn",
        items: [
          {
            label: "All guides",
            note: "How each process runs, step by step",
            to: "/guides",
            icon: BookOpen,
            job: "benefits",
          },
          {
            label: "The method",
            note: "Five gates and the documents behind them",
            to: "/framework",
            icon: GraduationCap,
            job: "plan",
          },
          {
            label: "Map the change",
            note: "Finance, people and projects on one page",
            to: "/explore",
            icon: Route,
            job: "map",
          },
        ],
      },
      {
        title: "Australia",
        items: [
          { label: "State by state", to: "/locales" },
          { label: "New South Wales", to: "/locales/NSW" },
          { label: "Victoria", to: "/locales/VIC" },
          { label: "Queensland", to: "/locales/QLD" },
          { label: "Western Australia", to: "/locales/WA" },
        ],
      },
      {
        title: "Get going",
        items: [
          { label: "Start from your industry", to: "/start" },
          { label: "Examples", to: "/examples" },
          { label: "How it works", to: "/demo" },
          { label: "Security and privacy", to: "/disclaimer" },
        ],
      },
    ],
    card: {
      job: "benefits",
      title: "Australia, state by state",
      note: "Payroll tax, leave, superannuation and awards for every state and territory.",
      to: "/locales",
      go: "Pick a state",
    },
    foot: { label: "Everything in the library", to: "/guides" },
  },
];

/** Icons other parts of the site borrow, so one job always wears one icon. */
export { JOB_ICON };
