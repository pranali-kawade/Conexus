"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// Shown instead of a page if something unexpected breaks while rendering it. Users see a calm message;
// the real error goes to the browser console (and the server log, matched by `digest`).
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error("[page] render failed:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground">Please try again. If it keeps happening, come back in a few minutes.</p>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
