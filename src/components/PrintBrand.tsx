import { BRAND, LOCKUP_SVG_INNER } from "@/lib/brand-assets";
import { useSession } from "@/lib/import/session";
import { usePartner } from "@/lib/partner";

/**
 * Shown only when a page is printed or saved as PDF (the status reports,
 * benefits report, maps and blueprints): the ezrp logo and the project at the
 * top, and a provenance line at the end. The site header and footer are
 * hidden in print.
 */
export function PrintBrand({ end = false }: { end?: boolean }) {
  const s = useSession();
  const partner = usePartner();
  const org = s.intake.organisation;
  const date = new Date().toLocaleDateString("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  if (end)
    return (
      <div className="mx-5 mt-10 hidden border-t border-[#d0d7e2] pt-3 text-[11px] text-[#5b6478] print:block">
        {partner
          ? partner.firm && `Prepared by ${partner.firm}. `
          : `Made with ${BRAND.site} · ${BRAND.name}. `}
        Generated from your files and answers, then edited by you. General guidance, not
        professional advice: check it with the people who do the work.
      </div>
    );
  return (
    <div className="mb-6 hidden items-end justify-between gap-6 border-b-[3px] border-[#ed6531] px-5 pb-3 print:flex">
      {partner ? (
        <p className="text-base font-semibold text-[#08122c]">{partner.firm}</p>
      ) : (
        <svg
          viewBox="0 0 432 64"
          role="img"
          aria-label={BRAND.name}
          className="h-8 w-auto"
          dangerouslySetInnerHTML={{ __html: LOCKUP_SVG_INNER }}
        />
      )}
      <p className="text-right text-xs text-[#5b6478]" suppressHydrationWarning>
        {org ? `${org} · ` : ""}
        {date}
      </p>
    </div>
  );
}
