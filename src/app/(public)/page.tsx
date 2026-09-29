import Link from "next/link";
import { headers } from "next/headers";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const STEPS = [
  { title: "Describe", text: "Tell Conexus what you need in plain English — no code, no setup." },
  { title: "See it", text: "It designs a team of AI agents and draws it on a visual canvas you can edit." },
  { title: "Run it", text: "Your agents work with real tools: Gmail, Calendar, Sheets, the web and your PDFs." },
];

// Home page: what Conexus is, then sign up / log in.
export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-16 items-center px-6">
        <span className="text-lg font-semibold">Conexus</span>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-6 pt-16 pb-24 text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">From a sentence to a team of AI agents.</h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Conexus turns a plain-English business need into a working multi-agent workflow that you can see, edit
          and run.
        </p>

        <div className="mt-16 grid w-full gap-8 text-left sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title}>
              <p className="text-sm text-muted-foreground">0{i + 1}</p>
              <p className="mt-1 font-medium">{step.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 w-full max-w-xs space-y-3">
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
      </main>

      <footer className="py-6 text-center text-sm text-muted-foreground">Conexus · MGM-JNEC final-year project</footer>
    </div>
  );
}
