import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

/** A lesson the reviewer accepted, as the public reads it. */
export type FieldLesson = {
  id: string;
  kind: "addition" | "new_topic" | "gotcha";
  target_slug: string | null;
  stream: string;
  title: string;
  body: string;
  au_only: boolean;
  sources: { title: string; url: string }[];
  sightings: number;
  reviewed_at: string | null;
};

const COLS = "id, kind, target_slug, stream, title, body, au_only, sources, sightings, reviewed_at";

/**
 * Accepted lessons: for one guide when a slug is given, else the most recent.
 * Row-level security only lets the public read accepted lessons.
 */
export function useFieldLessons(slug?: string, limit = 12): FieldLesson[] {
  const [rows, setRows] = useState<FieldLesson[]>([]);
  useEffect(() => {
    let live = true;
    let q = supabase
      .from("library_lessons")
      .select(COLS)
      .eq("status", "accepted")
      .order("reviewed_at", { ascending: false })
      .limit(limit);
    if (slug) q = q.eq("target_slug", slug);
    q.then(({ data }) => {
      if (live && data) setRows(data as unknown as FieldLesson[]);
    });
    return () => {
      live = false;
    };
  }, [slug, limit]);
  return rows;
}

/** Whether the signed-in person reviews what the Library learns. */
export function useIsReviewer(): boolean {
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  const [yes, setYes] = useState(false);
  useEffect(() => {
    if (!signedIn) {
      setYes(false);
      return;
    }
    let live = true;
    import("./lessons.functions")
      .then(({ amReviewer }) => amReviewer())
      .then((r) => live && setYes(r.reviewer))
      .catch(() => live && setYes(false));
    return () => {
      live = false;
    };
  }, [signedIn]);
  return yes;
}
