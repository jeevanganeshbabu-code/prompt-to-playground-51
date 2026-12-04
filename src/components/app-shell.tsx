import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, FileText, GitCompareArrows, LayoutDashboard, Lightbulb, ListChecks, LogOut, Menu, ScanSearch, Settings } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/analyzer", label: "Compliance Analyzer", icon: ScanSearch },
  { to: "/results", label: "Analysis Results", icon: ListChecks },
  { to: "/conflicts", label: "Conflict Resolver", icon: GitCompareArrows },
  { to: "/solutions", label: "Solution Generator", icon: Lightbulb },
  { to: "/regulations", label: "Regulatory Database", icon: BookOpen },
  { to: "/reports", label: "Reports", icon: FileText },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          {...(onNavigate ? { onClick: onNavigate } : {})}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          activeProps={{ className: "bg-accent text-foreground shadow-glow" }}
        >
          <Icon className="size-4 shrink-0" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({ email, children }: { email: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const account = (
    <div className="border-t border-border pt-4">
      <p className="truncate px-3 text-xs text-muted-foreground" title={email}>
        {email}
      </p>
      <Button variant="ghost" className="mt-1 w-full justify-start gap-3 px-3 text-muted-foreground" onClick={signOut}>
        <LogOut /> Sign out
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col justify-between border-r border-sidebar-border bg-sidebar/80 p-4 backdrop-blur-xl lg:flex">
        <div>
          <Link to="/dashboard" className="mb-6 block px-2 pt-1">
            <Logo />
          </Link>
          <Nav />
        </div>
        {account}
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Link to="/dashboard">
          <Logo />
        </Link>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-72 flex-col justify-between bg-sidebar p-4">
            <div>
              <SheetTitle className="mb-6 px-2">
                <Logo />
              </SheetTitle>
              <Nav onNavigate={() => setOpen(false)} />
            </div>
            {account}
          </SheetContent>
        </Sheet>
      </header>

      <main className="rise-in mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">{children}</main>
    </div>
  );
}
