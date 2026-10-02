"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";

type Props = { label: string; variant?: "default" | "outline"; className?: string };

// Sign up and log in are the same Google flow: the first sign-in creates the account.
export default function GoogleSignInButton({ label, variant = "default", className }: Props) {
  const [isLoading, setIsLoading] = useState(false);

  async function handleClick() {
    setIsLoading(true);
    // On success Better Auth redirects the browser to Google. On failure it returns an error instead of
    // throwing (and a network failure throws), so both are shown to the user.
    try {
      const { error } = await signIn.social({ provider: "google", callbackURL: "/dashboard" });
      if (!error) return; // the browser is on its way to Google
      console.error("[auth] Google sign-in failed:", error);
      toast.error(error.message || `Google sign-in failed (${error.status}). Check the server terminal.`);
    } catch (error) {
      console.error("[auth] Google sign-in failed:", error);
      toast.error("Could not reach the server. Is `npm run dev` running?");
    }
    setIsLoading(false);
  }

  return (
    <Button size="lg" variant={variant} className={className} onClick={handleClick} disabled={isLoading}>
      {isLoading && <Loader2 className="animate-spin" />}
      {label}
    </Button>
  );
}
