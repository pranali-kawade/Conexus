import Link from "next/link";
import { headers } from "next/headers";
import { ArrowDown, Bot, MessageSquare, Play, Users, Workflow, Wrench } from "lucide-react";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const STEPS = [
  { icon: MessageSquare, title: "Describe", text: "Say what you need in plain English." },
  { icon: Workflow, title: "See it", text: "Conexus designs a team of agents on a canvas you can edit." },
  { icon: Play, title: "Run it", text: "Agents use real tools: Gmail, Calendar, Sheets, the web, your PDFs." },
];

// A static picture of what Conexus builds (same look as the canvas), shown on the home page.
const PREVIEW_WORKERS = [
  { name: "Sheet Logger", tool: "sheet_insert_row" },
  { name: "Email Writer", tool: "send_email" },
];

function Preview() {
  return (
    <div className="w-full rounded-2xl border bg-muted/40 p-6 text-left shadow-sm">
      <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm">
        <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
        <span>Log my expenses to Google Sheets and email me a weekly summary.</span>
      </div>

      <ArrowDown className="mx-auto my-3 size-4 text-muted-foreground" />

      <div className="mx-auto w-fit rounded-lg border-2 border-foreground/20 bg-background px-4 py-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <Bot className="size-4" /> Expense Manager
        </span>
      </div>
      <div className="mx-auto h-4 w-px bg-border" />
      <div className="mx-auto h-px w-1/2 bg-border" />

      {/* No gap: each column's centre sits exactly under an end of the horizontal line above. */}
      <div className="grid grid-cols-2">
        {PREVIEW_WORKERS.map((w) => (
          <div key={w.name} className="flex flex-col items-center">
            <div className="h-4 w-px bg-border" />
            <div className="rounded-lg border bg-background px-3 py-2 text-sm">
              <span className="flex items-center gap-2">
                <Users className="size-3.5 text-muted-foreground" /> {w.name}
              </span>
            </div>
            <div className="h-3 w-px bg-border" />
            <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-xs text-emerald-800">
              <Wrench className="size-3" /> {w.tool}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Home page: what Conexus is, then sign up / log in.
export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-16 items-center gap-2 px-6">
        <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-background">
          <Workflow className="size-4" />
        </span>
        <span className="text-lg font-semibold">Conexus</span>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-6 pt-14 pb-24 text-center">
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
          Describe it.
          <br />
          Your{" "}
          <span className="underline decoration-emerald-500 decoration-4 underline-offset-8">agents</span> build
          it.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Conexus turns one plain-English sentence into a working team of AI agents that you can see, edit and run.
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

        <div className="mt-16 w-full max-w-xl">
          <Preview />
        </div>

        <div className="mt-16 grid w-full gap-8 text-left sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon className="size-5" />
              <p className="mt-3 font-medium">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
