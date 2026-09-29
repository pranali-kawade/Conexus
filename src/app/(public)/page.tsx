import Link from "next/link";
import { headers } from "next/headers";
import { MessageSquare, Play, Sparkles, Workflow } from "lucide-react";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const STEPS = [
  { icon: MessageSquare, title: "Describe", text: "Tell Conexus what you need in plain English. No code, no setup." },
  { icon: Workflow, title: "See it", text: "It designs a team of AI agents and draws it on a canvas you can edit." },
  { icon: Play, title: "Run it", text: "Your agents use real tools: Gmail, Calendar, Sheets, the web and your PDFs." },
];

// Home page: what Conexus is, then sign up / log in.
export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      {/* Soft coloured glow behind the hero. */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[800px] -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-300/40 via-sky-300/40 to-emerald-300/40 blur-3xl" />

      <header className="relative flex h-16 items-center px-6">
        <span className="text-lg font-semibold">Conexus</span>
      </header>

      <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-6 pt-16 pb-24 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-3 py-1 text-sm text-muted-foreground">
          <Sparkles className="size-3.5 text-violet-500" /> Prompt-to-Agent
        </span>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">
          From a sentence to a{" "}
          <span className="bg-gradient-to-r from-violet-600 to-sky-500 bg-clip-text text-transparent">
            team of AI agents
          </span>
          .
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Conexus turns a plain-English business need into a working multi-agent workflow that you can see, edit
          and run.
        </p>

        <div className="mt-10 w-full max-w-xs space-y-3">
          {session ? (
            <Button size="lg" className="w-full" asChild>
              <Link href="/dashboard">Open your projects</Link>
            </Button>
          ) : (
            <>
              <GoogleSignInButton label="Sign up with Google" />
              <GoogleSignInButton label="Log in" variant="outline" />
            </>
          )}
        </div>

        <div className="mt-20 grid w-full gap-4 text-left sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border bg-background/70 p-5 transition-shadow hover:shadow-md">
              <span className="flex size-9 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                <Icon className="size-4" />
              </span>
              <p className="mt-3 font-medium">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
