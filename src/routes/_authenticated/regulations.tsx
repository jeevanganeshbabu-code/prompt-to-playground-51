import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DemoBadge, StatusBadge } from "@/components/badges";
import { EmptyState, PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { sourceFlag } from "@/lib/analysis-core";
import { COUNTRIES } from "@/lib/analysis-schema";
import { appHead } from "@/lib/head";
import { regulationsQuery } from "@/lib/queries";

const str = (v: unknown, fallback: string) => (typeof v === "string" ? v : fallback);

export const Route = createFileRoute("/_authenticated/regulations")({
  head: () => appHead("Regulatory Database", "Search regulations by country, authority, section and verification status."),
  validateSearch: (s: Record<string, unknown>) => ({
    q: str(s["q"], ""),
    country: str(s["country"], "all"),
    status: str(s["status"], "all"),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(regulationsQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Regulations,
});

const blank = { name: "", country: "", authority: "", section: "", legal_text: "", text_type: "summary", effective_date: "", source_url: "", verified: "unverified" };

function AddRegulation({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(blank);
  const queryClient = useQueryClient();
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("regulations").insert({
        name: f.name.trim(),
        country: f.country,
        authority: f.authority.trim(),
        section: f.section.trim(),
        legal_text: f.legal_text.trim(),
        text_type: f.text_type,
        effective_date: f.effective_date || null,
        source_url: f.source_url.trim(),
        verification_status: f.verified,
        last_verified_at: f.verified === "verified" ? new Date().toISOString() : null,
        created_by: userId,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["regulations"] });
      toast.success("Regulation added");
      setF(blank);
      setOpen(false);
    },
    onError: () => toast.error("The regulation could not be saved"),
  });
  const set = (k: keyof typeof blank, v: string) => setF((p) => ({ ...p, [k]: v }));

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!f.country) return void toast.error("Choose a country.");
    if (f.source_url && !/^https?:\/\//.test(f.source_url)) return void toast.error("The official source must be a web address starting with http.");
    add.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="brand">
          <Plus /> Add regulation
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add a regulation</DialogTitle>
          <DialogDescription>Enter only what you have read in the official source. This entry is visible to you alone.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="r-name">Regulation name</Label>
            <Input id="r-name" required maxLength={200} value={f.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="r-country">Country</Label>
              <Select value={f.country} onValueChange={(v) => set("country", v)}>
                <SelectTrigger id="r-country">
                  <SelectValue placeholder="Choose" />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-authority">Regulatory authority</Label>
              <Input id="r-authority" maxLength={200} value={f.authority} onChange={(e) => set("authority", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-section">Legal article or section</Label>
              <Input id="r-section" required maxLength={200} value={f.section} onChange={(e) => set("section", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-date">Effective date</Label>
              <Input id="r-date" type="date" value={f.effective_date} onChange={(e) => set("effective_date", e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r-text">Legal text</Label>
            <Textarea id="r-text" required rows={4} maxLength={4000} value={f.legal_text} onChange={(e) => set("legal_text", e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="r-type">The text above is</Label>
              <Select value={f.text_type} onValueChange={(v) => set("text_type", v)}>
                <SelectTrigger id="r-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="summary">My own summary</SelectItem>
                  <SelectItem value="verbatim">Copied from the official text</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-status">Verification status</Label>
              <Select value={f.verified} onValueChange={(v) => set("verified", v)}>
                <SelectTrigger id="r-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unverified">Unverified</SelectItem>
                  <SelectItem value="verified">I checked it against the official source today</SelectItem>
                  <SelectItem value="outdated">Outdated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r-url">Official source URL</Label>
            <Input id="r-url" type="url" placeholder="https://" maxLength={500} value={f.source_url} onChange={(e) => set("source_url", e.target.value)} />
          </div>
          <Button type="submit" variant="brand" className="w-full" disabled={add.isPending}>
            {add.isPending ? "Saving…" : "Save regulation"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Regulations() {
  const { data: regs } = useSuspenseQuery(regulationsQuery);
  const { q, country, status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["regulations"] });

  const verify = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("regulations").update({ verification_status: "verified", last_verified_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Marked as verified today");
    },
    onError: () => toast.error("The entry could not be updated"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("regulations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Regulation deleted");
    },
    onError: () => toast.error("The entry could not be deleted"),
  });

  const countries = [...new Set(regs.map((r) => r.country))];
  const needle = q.trim().toLowerCase();
  const shown = regs.filter((r) => {
    if (country !== "all" && r.country !== country) return false;
    if (status !== "all" && sourceFlag(r) !== status) return false;
    if (!needle) return true;
    return [r.name, r.country, r.authority, r.section, r.legal_text].some((v) => v.toLowerCase().includes(needle));
  });

  return (
    <div>
      <PageHeader title="Regulatory Database" description="The sources the AI is allowed to cite. Starter entries are paraphrased summaries that have not been checked against the official text.">
        <AddRegulation userId={user.id} />
      </PageHeader>

      <div className="glass mb-4 grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search regulations"
            placeholder="Search by name, authority, section or text"
            className="pl-9"
            value={q}
            onChange={(e) => void navigate({ to: ".", search: (prev) => ({ ...prev, q: e.target.value }), replace: true })}
          />
        </div>
        <Select value={country} onValueChange={(v) => void navigate({ to: ".", search: (prev) => ({ ...prev, country: v }) })}>
          <SelectTrigger className="sm:w-48" aria-label="Filter by country">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All countries</SelectItem>
            {countries.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => void navigate({ to: ".", search: (prev) => ({ ...prev, status: v }) })}>
          <SelectTrigger className="sm:w-40" aria-label="Filter by verification status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="verified">Verified</SelectItem>
            <SelectItem value="unverified">Unverified</SelectItem>
            <SelectItem value="outdated">Outdated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className="mb-3 text-xs text-muted-foreground">
        {shown.length} of {regs.length} entries
      </p>

      {shown.length === 0 ? (
        <EmptyState title="No regulations match" text="Try a different search or filter, or add the regulation yourself." />
      ) : (
        <div className="space-y-3">
          {shown.map((r) => {
            const mine = r.created_by === user.id;
            return (
              <article key={r.id} className="glass p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={sourceFlag(r)} />
                  {r.is_demo ? <DemoBadge /> : null}
                  <span className="text-xs text-muted-foreground">
                    {r.country} · {mine ? "Added by you" : "Starter library"}
                  </span>
                </div>
                <h2 className="mt-2 font-semibold">{r.name}</h2>
                <p className="text-sm text-electric">{r.section}</p>
                <p className="mt-2 text-sm">
                  <span className="text-xs text-muted-foreground">{r.text_type === "summary" ? "Paraphrased summary, not statutory text: " : "Text as entered: "}</span>
                  {r.legal_text}
                </p>
                <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-muted-foreground sm:grid-cols-3">
                  <div>
                    <dt className="inline">Authority: </dt>
                    <dd className="inline text-foreground">{r.authority || "not recorded"}</dd>
                  </div>
                  <div>
                    <dt className="inline">Effective date: </dt>
                    <dd className="inline text-foreground">{r.effective_date ? new Date(r.effective_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "not recorded"}</dd>
                  </div>
                  <div>
                    <dt className="inline">Last verified: </dt>
                    <dd className="inline text-foreground">{r.last_verified_at ? new Date(r.last_verified_at).toLocaleDateString("en-GB") : "never"}</dd>
                  </div>
                </dl>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {r.source_url ? (
                    <a href={r.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-electric hover:underline">
                      Official source <ExternalLink className="size-3" />
                    </a>
                  ) : null}
                  {mine ? (
                    <>
                      <Button size="sm" variant="outline" className="ml-auto" disabled={verify.isPending} onClick={() => verify.mutate(r.id)}>
                        <ShieldCheck /> Mark verified today
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${r.name} ${r.section}`}
                        disabled={remove.isPending}
                        onClick={() => {
                          if (window.confirm("Delete this regulation from your library?")) remove.mutate(r.id);
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
