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
    // throwing (and a network failure throws). Either way the details are logged and the user sees a plain message.
    try {
      const { error } = await signIn.social({ provider: "google", callbackURL: "/dashboard" });
      if (!error) return; // the browser is on its way to Google
      console.error("[auth] Google sign-in failed:", error);
      toast.error("We couldn't sign you in right now. Please try again in a moment.");
    } catch (error) {
      console.error("[auth] Google sign-in failed:", error);
      toast.error("Can't reach Conexus right now. Check your connection and try again.");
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
