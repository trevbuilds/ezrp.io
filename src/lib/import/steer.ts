/**
 * "Did we miss anything?" understands instructions as well as facts. The
 * message goes to /api/steer, which proposes an action; nothing changes until
 * the person says "Do it", and everything taken out can be put back.
 */
import { aiFetch } from "@/lib/allowance";
import { getAuthState } from "@/lib/auth";
import { projectTitle, splitProject } from "@/lib/saved-projects";
import { redrawMaps, removeMaps, removeSource } from "./run";
import { getSession } from "./session";

export type Steer = {
  action: "note" | "remove_sources" | "remove_maps" | "split" | "redraw";
  sources: string[];
  maps: string[];
  newProject: string;
  reply: string;
  /** The maps' names when it was proposed, as they leave the session once done. */
  labels?: string[];
};

const from = (ref: string) => ref.split("!")[0]?.trim() ?? "";

/** Works out what the message asks for. Falls back to keeping it as a note. */
export async function readSteer(message: string): Promise<Steer> {
  const s = getSession();
  const maps = s.runs
    .filter((r) => r.status === "done")
    .map((r) => ({
      id: r.id,
      name: r.name,
      valueStream: r.map.valueStream ?? "",
      sources: [...new Set((r.map.steps ?? []).flatMap((st) => (st?.sources ?? []).map(from)))]
        .filter(Boolean)
        .slice(0, 30),
    }));
  const sources = [
    ...new Set(s.workbooks.flatMap((w) => [w.fileName, ...w.sheets.map((sh) => sh.name)])),
  ].slice(0, 60);
  const res = await aiFetch("/api/steer", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      message,
      organisation: s.intake.organisation || undefined,
      project: projectTitle(s),
      sources,
      maps,
    }),
  });
  const body = (await res.json().catch(() => null)) as
    (Partial<Steer> & { message?: string }) | null;
  if (!res.ok || !body?.action) throw new Error(body?.message ?? "Couldn't read that just now.");
  return {
    action: body.action,
    sources: body.sources ?? [],
    maps: body.maps ?? [],
    newProject: body.newProject ?? "",
    reply: body.reply ?? "",
    labels: mapNames(body.maps ?? []),
  };
}

/** Names of the maps a proposal touches, for the confirm card. */
export function mapNames(ids: string[]): string[] {
  const runs = getSession().runs;
  return ids.map((id) => runs.find((r) => r.id === id)?.name ?? id);
}

/** Carries out a confirmed proposal. Returns what to tell the person. */
export async function doSteer(steer: Steer): Promise<{ text: string; openId?: string }> {
  const names = steer.labels ?? mapNames(steer.maps);
  const them = names.length === 1 ? "it" : "them";
  switch (steer.action) {
    case "remove_sources": {
      let changed = 0;
      for (const name of steer.sources) changed += removeSource(name);
      return {
        text: `Done. Took out ${steer.sources.join(", ")}${
          changed
            ? ` and the steps only they supported, in ${changed} map${changed === 1 ? "" : "s"}`
            : ""
        }. Earlier drawings are kept under Versions, and Scope onwards shows what changed, with Regenerate.`,
      };
    }
    case "remove_maps": {
      removeMaps(steer.maps);
      return {
        text: `Done. Took out ${names.join(", ")}. ${names.length === 1 ? "It's" : "They're"} set aside on the project page, where you can put ${them} back.`,
      };
    }
    case "split": {
      const name = steer.newProject.trim() || "Split-out project";
      const signedIn = getAuthState().status === "signed-in";
      const newId = signedIn ? await splitProject(steer.maps, name) : null;
      removeMaps(steer.maps, newId ? name : undefined);
      for (const source of steer.sources) removeSource(source);
      return newId
        ? {
            text: `Done. Moved ${names.join(", ")} into a new project, "${name}". This project keeps the rest, and Scope onwards shows what changed, with Regenerate.`,
            openId: newId,
          }
        : {
            text: `Took ${names.join(", ")} out of this project and set ${them} aside on the project page. Sign in to keep ${them} as a project of ${names.length === 1 ? "its" : "their"} own.`,
          };
    }
    case "redraw": {
      if (!getSession().workbooks.length) {
        return {
          text: "To redraw, drop the files in again (they aren't kept once the tab closes), then ask again.",
        };
      }
      void redrawMaps(steer.maps);
      return { text: `Redrawing ${names.join(", ")}. The last versions are kept.` };
    }
    default:
      return { text: steer.reply };
  }
}
