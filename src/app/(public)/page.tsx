import Link from "next/link";
import { headers } from "next/headers";
import {
  Bot,
  Calendar,
  FileText,
  Globe,
  Image as ImageIcon,
  Mail,
  MessageSquare,
  Play,
  Sheet,
  Users,
  Workflow,
  Wrench,
} from "lucide-react";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const STEPS = [
  { icon: MessageSquare, title: "Describe", text: "Say what you need in plain English. No code, no setup." },
  { icon: Workflow, title: "See it", text: "Conexus designs a team of AI agents and draws it on a canvas you can edit." },
  { icon: Play, title: "Run it", text: "Your agents do the work with real tools, right from the Execution tab." },
];

const TOOLS = [
  { icon: Mail, name: "Gmail" },
  { icon: Calendar, name: "Calendar" },
  { icon: Sheet, name: "Sheets" },
  { icon: Globe, name: "Web search" },
  { icon: FileText, name: "Your PDFs" },
  { icon: ImageIcon, name: "Images" },
];

const WORKERS = [
  { name: "Sheet Logger", tool: "sheet_insert_row" },
  { name: "Email Writer", tool: "send_email" },
];

// Every section uses the same width, so the page lines up from top to bottom.
const CONTAINER = "mx-auto w-full max-w-5xl px-6";

// Sign-up / log-in buttons, or a dashboard link when already signed in.
function AuthButtons({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return (
      <Button size="lg" asChild>
        <Link href="/dashboard">Open your projects</Link>
      </Button>
    );
  }
  return (
    <div className="flex flex-col justify-center gap-3 sm:flex-row">
      <GoogleSignInButton label="Sign up with Google" />
      <GoogleSignInButton label="Log in" variant="outline" />
    </div>
  );
}

// A static picture of what Conexus builds, in the canvas colours: manager = primary, worker = sky, tool = rose.
function Preview() {
  return (
    <div className="rounded-2xl border bg-background p-6 shadow-sm">
      <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm">
        <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
        Log my expenses to Google Sheets and email me a weekly summary.
      </div>

      <div className="flex flex-col items-center">
        <div className="h-6 w-px bg-border" />
        <div className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          <Bot className="size-4" /> Expense Manager
        </div>
        <div className="h-6 w-px bg-border" />
      </div>

      {/* Two equal columns; the connecting line runs between their centres (25% → 75%). */}
      <div className="relative grid grid-cols-2">
        <div className="absolute top-0 right-1/4 left-1/4 h-px bg-border" />
        {WORKERS.map((w) => (
          <div key={w.name} className="flex flex-col items-center">
            <div className="h-6 w-px bg-border" />
            <div className="flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
              <Users className="size-4" /> {w.name}
            </div>
            <div className="h-4 w-px bg-border" />
            <span className="flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 font-mono text-xs text-rose-800">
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
    <div className="min-h-screen">
      <header className={`${CONTAINER} flex h-16 items-center gap-2`}>
        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Workflow className="size-4" />
        </span>
        <span className="text-lg font-semibold">Conexus</span>
      </header>

      {/* Hero */}
      <section className={`${CONTAINER} pt-20 pb-20 text-center`}>
        <h1 className="mx-auto max-w-3xl text-5xl font-bold tracking-tight sm:text-6xl">
          Describe it. Your <span className="rounded-lg bg-primary px-2 text-primary-foreground">agents</span> build
          it.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
          Conexus turns one plain-English sentence into a working team of AI agents that you can see, edit and run.
        </p>
        <div className="mt-10">
          <AuthButtons signedIn={!!session} />
        </div>
      </section>

      {/* Preview: explanation on the left, the picture on the right (stacked on phones). */}
      <section className={CONTAINER}>
        <div className="grid items-center gap-10 rounded-3xl bg-muted/50 p-8 md:grid-cols-2 md:p-12">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">One sentence in. A team of agents out.</h2>
            <p className="mt-4 text-muted-foreground">
              Conexus picks the agents, gives each one the right tools and writes their instructions. You see the
              whole team on a canvas before anything runs, and you can change any part of it.
            </p>
          </div>
          <Preview />
        </div>
      </section>

      {/* How it works */}
      <section className={`${CONTAINER} py-24`}>
        <h2 className="text-center text-3xl font-semibold tracking-tight">How it works</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border p-6">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-5" />
              </span>
              <p className="mt-4 font-medium">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tools */}
      <section className={CONTAINER}>
        <div className="rounded-3xl bg-muted/50 p-8 text-center md:p-12">
          <h2 className="text-3xl font-semibold tracking-tight">Works with the tools you already use</h2>
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {TOOLS.map(({ icon: Icon, name }) => (
              <div key={name} className="flex flex-col items-center gap-2 rounded-2xl bg-background p-5 text-sm">
                <Icon className="size-5" />
                {name}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className={`${CONTAINER} py-24 text-center`}>
        <h2 className="text-3xl font-semibold tracking-tight">Build your first agent team in a minute.</h2>
        <div className="mt-8">
          <AuthButtons signedIn={!!session} />
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">Conexus</footer>
    </div>
  );
}
