import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function AuthCta({ size = "default", signedOutLabel = "Get started" }: { size?: ButtonProps["size"]; signedOutLabel?: string }) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);
  return (
    <Button asChild variant="brand" size={size}>
      {signedIn ? <Link to="/dashboard">Open dashboard</Link> : <Link to="/auth">{signedOutLabel}</Link>}
    </Button>
  );
}
