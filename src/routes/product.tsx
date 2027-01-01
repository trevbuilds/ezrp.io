import { createFileRoute, Link } from "@tanstack/react-router";

import {
  BadgeCheck,
  BookOpen,
  Bug,
  Cable,
  Camera,
  CircleHelp,
  ClipboardList,
  DoorOpen,
  Factory,
  FileSignature,
  FileSpreadsheet,
  FileText,
  Files,
  FolderSearch,
  Gauge,
  GitCompare,
  History,
  ListChecks,
  ListTodo,
  MapPinned,
  MessageCircleQuestion,
  MessagesSquare,
  Milestone,
  MonitorSmartphone,
  Network,
  Package,
  PhoneCall,
  Plug,
  Presentation,
  Quote,
  Radar,
  Reply,
  Rows3,
  Rocket,
  Ruler,
  Scale,
  Share2,
  Sheet,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Table2,
  TrendingUp,
  TriangleAlert,
  Undo2,
  Upload,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";

import { Glyph } from "@/components/site/glyph";
import { SiteShell } from "@/components/SiteShell";
import {
  Arrow,
  CARD,
  GO,
  PageHead,
  PRIMARY,
  SECONDARY,
  StartBand,
  WRAP,
} from "@/components/site/parts";
import { tint } from "@/content/jobs";
import { product, type ProductGroup } from "@/content/product";

const TITLE = "Everything ezrp does · Easy Resource Planning";
const ABOUT =
  "From workshop transcripts to process maps, scope, a selection pack, a programme plan, change control and benefits, with exports to Word, Excel, PowerPoint and Visio.";

export const Route = createFileRoute("/product")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: ABOUT },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: ABOUT },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ezrp.io/product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://ezrp.io/product" }],
  }),
  component: Product,
});

/** One group: what it is on a block of its colour, and each thing it does beside it. */
const GROUP_ICON: Record<string, LucideIcon> = {
  reads: Upload,
  share: Share2,
  library: BookOpen,
  care: ShieldCheck,
};

/** A glyph for each thing ezrp does, so the page reads at a glance. */
const ITEM_ICON: Record<string, LucideIcon> = {
  transcripts: MessagesSquare,
  documents: FileText,
  sheets: Sheet,
  "maps-in": Workflow,
  photos: Camera,
  swimlanes: Rows3,
  sources: Quote,
  pain: TriangleAlert,
  gaps: CircleHelp,
  people: Users,
  blueprints: Network,
  fit: ListChecks,
  integrations: Cable,
  gotchas: Bug,
  scenarios: GitCompare,
  industry: Factory,
  requirements: ClipboardList,
  tender: FileSignature,
  demos: Presentation,
  scoring: Table2,
  references: PhoneCall,
  respond: Reply,
  gates: DoorOpen,
  tasks: ListTodo,
  status: Gauge,
  templates: Files,
  golive: Rocket,
  setup: SlidersHorizontal,
  control: Shuffle,
  versions: History,
  watched: FolderSearch,
  impact: Radar,
  register: TrendingUp,
  measures: Ruler,
  office: FileSpreadsheet,
  "maps-out": Workflow,
  pack: Package,
  branding: BadgeCheck,
  connections: Plug,
  guides: BookOpen,
  states: MapPinned,
  method: Milestone,
  ask: MessageCircleQuestion,
  browser: MonitorSmartphone,
  restore: Undo2,
  "no-vendor": Scale,
};

function Group({ group }: { group: ProductGroup }) {
  return (
    <section
      id={group.id}
      aria-labelledby={`${group.id}-title`}
      className="grid scroll-mt-24 gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]"
    >
      <div
        className="sheen flex flex-col rounded-[20px] p-7 md:p-9 lg:min-h-[300px]"
        style={tint(group.job)}
      >
        <p className="flex items-center gap-3 text-[14.5px] font-medium">
          <Glyph icon={GROUP_ICON[group.id]} job={group.job} plain />
          {group.label}
        </p>
        <h2
          id={`${group.id}-title`}
          className="mt-3 text-balance text-[27px] font-semibold leading-[1.1] tracking-[-0.028em] md:text-[34px]"
        >
          {group.title}
        </h2>
        <p className="mt-4 max-w-[420px] text-[16px] leading-[1.55] opacity-90">{group.lead}</p>
        {group.more && (
          <Link to={group.more.to} className={`${GO} mt-auto pt-8 font-semibold`}>
            {group.more.label}
            <Arrow />
          </Link>
        )}
      </div>
      <ul className="grid content-start gap-3 sm:grid-cols-2">
        {group.items.map((item) => (
          <li key={item.id} className={`${CARD} p-6`}>
            <Glyph icon={ITEM_ICON[item.id]} job={group.job} className="mb-4" />
            <h3 className="text-[17px] font-semibold leading-[1.25] tracking-[-0.012em]">
              {item.name}
            </h3>
            <p className="mt-2 text-[15px] leading-[1.55] text-muted-foreground">{item.note}</p>
            {item.soon && (
              <p className="mt-3 inline-block rounded-full bg-muted px-2.5 py-1 text-[13px] font-medium">
                Being switched on
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Product() {
  return (
    <SiteShell>
      <PageHead
        title="Everything ezrp does."
        aside={
          <div className="flex flex-wrap gap-3">
            <Link to="/" hash="start" className={PRIMARY}>
              Drop in your notes
            </Link>
            <Link to="/examples" className={SECONDARY}>
              Open the examples
            </Link>
          </div>
        }
      >
        One project. Every part starts from what the last one made. Nothing typed twice.
      </PageHead>

      <nav aria-label="On this page" className={`${WRAP} pb-10 md:pb-14`}>
        <ul className="flex flex-wrap gap-2">
          {product.map((g) => (
            <li key={g.id}>
              <a
                href={`#${g.id}`}
                className="inline-flex min-h-10 items-center gap-2.5 rounded-full bg-[var(--panel)] px-4 text-[14.5px] font-medium shadow-[0_1px_8px_rgba(0,0,0,.05)] transition-shadow hover:shadow-[0_2px_14px_rgba(0,0,0,.12)]"
              >
                <Glyph icon={GROUP_ICON[g.id]} job={g.job} size="sm" />
                {g.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className={`${WRAP} space-y-14 md:space-y-20`}>
        {product.map((g) => (
          <Group key={g.id} group={g} />
        ))}
      </div>

      <StartBand title="See it on your own notes.">
        Drop in one workshop transcript. The first map needs no account.
      </StartBand>
    </SiteShell>
  );
}
