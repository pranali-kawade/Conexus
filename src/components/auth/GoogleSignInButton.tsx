"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";

type Props = { label: string; variant?: "default" | "outline" };

// Sign up and log in are the same Google flow: the first sign-in creates the account.
export default function GoogleSignInButton({ label, variant = "default" }: Props) {
  const [isLoading, setIsLoading] = useState(false);

  async function handleClick() {
    setIsLoading(true);
    // On success Better Auth redirects the browser to Google. On failure it returns an error instead of
    // throwing, which used to be ignored (the button seemed to do nothing), so we show it.
    const { error } = await signIn.social({ provider: "google", callbackURL: "/dashboard" });
    if (error) {
      console.error("[auth] Google sign-in failed:", error);
      toast.error(error.message ?? "Could not start Google sign-in. Check the server console.");
      setIsLoading(false);
    }
  }

  return (
    <Button size="lg" variant={variant} className="w-full" onClick={handleClick} disabled={isLoading}>
      {isLoading && <Loader2 className="animate-spin" />}
      {label}
    </Button>
  );
}
