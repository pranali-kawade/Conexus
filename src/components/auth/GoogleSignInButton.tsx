"use client";

import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";

export default function GoogleSignInButton() {
  return (
    <Button
      className="w-full"
      onClick={() => signIn.social({ provider: "google", callbackURL: "/dashboard" })}
    >
      Continue with Google
    </Button>
  );
}
