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
  Sheet,
  Users,
  Workflow,
  Wrench,
} from "lucide-react";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const STEPS = [
  { title: "Describe", text: "Say what you need in plain English. No code, no setup." },
  { title: "See it", text: "Conexus designs a team of AI agents and draws it on a canvas you can edit." },
  { title: "Run it", text: "Your agents do the work with real tools, right from the Execution tab." },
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

// A static picture of what Conexus builds, drawn with the same colours as the real canvas:
// manager = primary, worker = sky, tool = rose.
function Preview() {
  return (
    <div className="rounded-2xl border bg-background p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-left text-sm">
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
      <header className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-6">
        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Workflow className="size-4" />
        </span>
        <span className="text-lg font-semibold">Conexus</span>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-3xl px-6 pt-20 pb-16 text-center">
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
          Describe it. Your <span className="text-primary">agents</span> build it.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
          Conexus turns one plain-English sentence into a working team of AI agents that you can see, edit and run.
        </p>
        <div className="mt-10">
          <AuthButtons signedIn={!!session} />
        </div>
      </section>

      {/* Preview */}
      <section className="bg-muted/40 py-16">
        <div className="mx-auto max-w-2xl px-6">
          <Preview />
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="text-center text-3xl font-semibold tracking-tight">How it works</h2>
        <div className="mt-12 grid gap-10 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="text-center">
              <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <p className="mt-4 font-medium">{step.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tools */}
      <section className="bg-muted/40 py-20">
        <div className="mx-auto max-w-5xl px-6 text-center">
          <h2 className="text-3xl font-semibold tracking-tight">Works with the tools you use</h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            {TOOLS.map(({ icon: Icon, name }) => (
              <span key={name} className="flex items-center gap-2 rounded-full border bg-background px-4 py-2 text-sm">
                <Icon className="size-4 text-primary" /> {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h2 className="text-3xl font-semibold tracking-tight">Build your first agent team in a minute.</h2>
        <div className="mt-8">
          <AuthButtons signedIn={!!session} />
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">Conexus</footer>
    </div>
  );
}
