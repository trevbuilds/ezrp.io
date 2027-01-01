import {
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Package,
  Printer,
  Workflow,
} from "lucide-react";
import type { RefObject } from "react";

import {
  downloadMapBpmn,
  downloadMapCsv,
  downloadMapDrawio,
  downloadMapJson,
  downloadMapMermaid,
  downloadMapPack,
  downloadMapPng,
  downloadMapSvg,
  downloadMapXlsx,
  type MapExport,
} from "@/lib/map-export";

/** The downloads for one map, current or future state. */
export function MapExports({
  svgRef,
  ...rest
}: Omit<MapExport, "svg"> & { svgRef: RefObject<SVGSVGElement | null> }) {
  const shape = "inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs transition";
  const btn = `${shape} border-[#d1d9d4] bg-white text-[#2d483b] hover:border-[#53b287]`;
  const run = (f: (m: MapExport) => unknown) => () => {
    const svg = svgRef.current;
    if (!svg) return;
    void Promise.resolve(f({ ...rest, svg })).catch(() => undefined);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button
        type="button"
        className={`${shape} border-[#0f3d2e] bg-[#0f3d2e] text-white hover:border-[#17845a]`}
        onClick={run(downloadMapPack)}
        title="PNG, SVG, draw.io, BPMN, Excel, CSV and JSON in one zip, with a README"
      >
        <Package className="size-3.5" /> Map pack (.zip)
      </button>
      <button type="button" className={btn} onClick={run(downloadMapPng)}>
        <ImageIcon className="size-3.5" /> PNG
      </button>
      <button type="button" className={btn} onClick={run(downloadMapSvg)}>
        <Download className="size-3.5" /> SVG
      </button>
      <button
        type="button"
        className={btn}
        onClick={() => {
          document.querySelectorAll<HTMLDetailsElement>(".csm details").forEach((d) => {
            d.open = true;
          });
          window.print();
        }}
      >
        <Printer className="size-3.5" /> PDF
      </button>
      <button
        type="button"
        className={btn}
        onClick={run(downloadMapDrawio)}
        title="An editable diagram for draw.io (diagrams.net)"
      >
        <Workflow className="size-3.5" /> draw.io
      </button>
      <button
        type="button"
        className={btn}
        onClick={run(downloadMapBpmn)}
        title="BPMN 2.0, for process modelling tools"
      >
        <Workflow className="size-3.5" /> BPMN
      </button>
      <button
        type="button"
        className={btn}
        onClick={run(downloadMapMermaid)}
        title="Mermaid text, for wikis and documents that draw it"
      >
        <Workflow className="size-3.5" /> Mermaid
      </button>
      <button type="button" className={btn} onClick={run(downloadMapXlsx)}>
        <FileSpreadsheet className="size-3.5" /> Steps (Excel)
      </button>
      <button type="button" className={btn} onClick={run(downloadMapCsv)}>
        <FileText className="size-3.5" /> CSV
      </button>
      <button type="button" className={btn} onClick={run(downloadMapJson)}>
        <FileJson className="size-3.5" /> JSON
      </button>
    </div>
  );
}
