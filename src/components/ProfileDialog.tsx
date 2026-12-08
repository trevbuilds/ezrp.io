import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { refreshAuth, useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export function ProfileDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const auth = useAuth();
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currentName = auth.status === "signed-in" ? auth.name : null;
  useEffect(() => { if (open) { setName(currentName ?? ""); setError(null); } }, [open, currentName]);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (auth.status !== "signed-in") return;
    setPending(true); setError(null);
    try {
      const { error } = await supabase.from("profiles").update({ display_name: name.trim() }).eq("id", auth.userId).select("id").single();
      if (error) throw error;
      await refreshAuth(); onOpenChange(false);
    } catch { setError("Couldn’t save your profile. Please try again."); } finally { setPending(false); }
  };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-[26rem]">
    <DialogHeader><DialogTitle>Your profile</DialogTitle><DialogDescription>{auth.status === "signed-in" ? auth.email : ""}</DialogDescription></DialogHeader>
    <form onSubmit={(event) => void save(event)} className="space-y-4">
      <label htmlFor="profile-name" className="text-sm">Display name</label>
      <Input id="profile-name" autoComplete="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} disabled={pending} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : "Save profile"}</Button>
    </form>
  </DialogContent></Dialog>;
}
