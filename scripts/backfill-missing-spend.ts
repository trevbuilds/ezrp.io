/**
 * Ops one-shot: backfill missing `$:` usage_events for unmatched AI credits.
 *
 *   bun scripts/backfill-missing-spend.ts           # dry run
 *   bun scripts/backfill-missing-spend.ts --apply    # write rows
 *
 * Needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY. Optional
 * ANTHROPIC_ADMIN_API_KEY refines tokens from the Usage Report API.
 */
import { backfillMissingSpend } from "../src/lib/spend-backfill.server";

const apply = process.argv.includes("--apply");

const result = await backfillMissingSpend({
  dryRun: !apply,
  useAnthropic: true,
});

console.log(
  JSON.stringify(
    {
      mode: apply ? "apply" : "dry-run",
      scanned: result.scanned,
      unmatched: result.unmatched,
      inserted: result.inserted,
      skipped: result.skipped,
      anthropic: result.anthropic,
      rows: result.rows.map((r) => ({
        creditId: r.creditId,
        subject: r.subject,
        kind: r.kind,
        at: r.at,
        costMilli: r.costMilli,
        source: r.meta.backfill_source,
        model: r.meta.model,
        project_id: r.meta.project_id,
        process_name: r.meta.process_name,
      })),
    },
    null,
    2,
  ),
);
