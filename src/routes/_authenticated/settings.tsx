import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { appHead } from "@/lib/head";
import { profileQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => appHead("Settings", "Your profile and password."),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SettingsPage,
});

function SettingsPage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ full_name: profile.full_name, company: profile.company, job_title: profile.job_title });
  const [password, setPassword] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("profiles").upsert({ id: profile.id, ...form, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile saved");
    },
    onError: () => toast.error("Your profile could not be saved"),
  });

  const changePassword = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    onSuccess: () => {
      setPassword("");
      toast.success("Password updated");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Your password could not be changed"),
  });

  const field = (key: keyof typeof form, label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={key}>{label}</Label>
      <Input id={key} maxLength={120} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
    </div>
  );

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" description="Manage your profile and how you sign in." />

      <form
        className="glass space-y-4 p-5 sm:p-6"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <h2 className="font-semibold">Profile</h2>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={profile.email} disabled />
        </div>
        {field("full_name", "Full name")}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("company", "Company")}
          {field("job_title", "Job title")}
        </div>
        <Button type="submit" variant="brand" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save profile"}
        </Button>
      </form>

      <form
        className="glass mt-4 space-y-4 p-5 sm:p-6"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          changePassword.mutate();
        }}
      >
        <h2 className="font-semibold">Password</h2>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input id="new-password" type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" variant="outline" disabled={changePassword.isPending}>
          {changePassword.isPending ? "Updating…" : "Update password"}
        </Button>
      </form>
    </div>
  );
}
