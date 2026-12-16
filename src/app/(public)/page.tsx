import Link from "next/link";
import { headers } from "next/headers";
import { ArrowDown, ArrowRight, CircleCheck, FileText, FolderOpen, GitBranch, Globe, Image, Play, Plug, ScanSearch, ShieldCheck } from "lucide-react";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import ConexusIllustration from "@/components/landing/ConexusIllustration";
import WorkflowWalkthrough from "@/components/landing/WorkflowWalkthrough";
import WorkspaceCanvasPreview from "@/components/landing/WorkspaceCanvasPreview";
import ExecutionMessage from "@/components/execution/ExecutionMessage";
import WorkflowDemo from "@/components/landing/WorkflowDemo";
import Brand from "@/components/layout/Brand";
import { getSessionSafely } from "@/lib/auth";
import "./landing.css";

const tools = [
  { icon: Globe, name: "Web research", text: "Find current information and bring source links into a report." },
  { icon: FileText, name: "Document analysis", text: "Find and summarize relevant passages from uploaded PDFs." },
  { icon: ScanSearch, name: "Project memory", text: "Retrieve relevant context from earlier work in the project." },
  { icon: Image, name: "Image analysis", text: "Inspect images and extract details a workflow needs." },
  { icon: FolderOpen, name: "Workspace files", text: "Search, read, and write project files as part of a workflow." },
  { icon: Plug, name: "External actions", text: "Prepare emails, spreadsheet updates, and events for approval." },
];

function StartButton({ signedIn, compact = false }: { signedIn: boolean; compact?: boolean }) {
  if (signedIn) return <Link href="/dashboard" className="landing-cta">{compact ? "My Projects" : "Open Workspace"}<ArrowRight size={17} /></Link>;
  return <GoogleSignInButton label={compact ? "Sign in" : "Open Workspace"} className={compact ? "landing-signin" : "landing-cta"} />;
}

export default async function HomePage() {
  const signedIn = Boolean(await getSessionSafely(await headers()));
  return (
    <div className="landing" id="top">
      <header className="landing-nav landing-wrap">
        <Brand />
        <nav aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#examples">Examples</a>
          <a href="#tools">Tools</a>
        </nav>
        <StartButton signedIn={signedIn} compact />
      </header>
      <main>
        <section className="landing-masthead">
          <div className="landing-hero landing-wrap">
            <div className="landing-intro">
              <div className="landing-hero-name">Conexus</div>
              <p className="landing-name-note"><i lang="la">Cōnexus</i> · Latin for “joining together,” from <i lang="la">conectere</i>.</p>
              <h1 className="landing-headline"><span>From your prompt</span>{" "}<em>to a connected <mark>workflow</mark>.</em></h1>
              <p>Conexus connects specialist AI agents, tools, and project context in an editable workflow, then coordinates them to deliver a result.</p>
              <div className="landing-actions">
                <StartButton signedIn={signedIn} />
                <a href="#examples">Explore examples <ArrowDown size={15} /></a>
              </div>
            </div>
            <ConexusIllustration />
          </div>
        </section>
        <div className="landing-wrap landing-shortcuts">
          <a href="#how-it-works"><GitBranch aria-hidden="true" size={21} /><span><strong>Editable agent teams</strong><small>See who does what on the canvas.</small></span><ArrowRight size={16} aria-hidden="true" /></a>
          <a href="#tools"><Plug aria-hidden="true" size={21} /><span><strong>Tool integrations</strong><small>Connect workflows to research, documents, and Google Workspace.</small></span><ArrowRight size={16} aria-hidden="true" /></a>
          <a href="#examples"><ShieldCheck aria-hidden="true" size={21} /><span><strong>Review before acting</strong><small>See what an agent proposes before approving.</small></span><ArrowRight size={16} aria-hidden="true" /></a>
        </div>
        <section className="landing-process" id="how-it-works">
          <div className="landing-wrap landing-steps">
            <div className="landing-section-heading">
              <h2>How it works</h2>
              <p>Follow a research assignment from the first request to the combined answer.</p>
            </div>
            <WorkflowWalkthrough />
          </div>
        </section>
        <section id="examples" className="landing-examples-band">
          <div className="landing-wrap landing-examples">
            <div className="examples-intro">
              <h2>Explore a workflow.</h2>
              <p>Explore how agent teams handle vendor reviews, financial reporting, and incident follow-up.</p>
            </div>
            <WorkflowDemo />
          </div>
        </section>
        <section id="tools" className="landing-tools-band">
          <div className="landing-wrap landing-tools">
            <div className="landing-section-heading">
              <h2>Tools that do the actual work.</h2>
              <p>Give each agent the tools it needs for its part of the workflow.</p>
            </div>
            <div className="landing-tool-grid" role="region" aria-label="Workflow tools" tabIndex={0}>
              {tools.map(({ icon: Icon, name, text }) => (
                <article key={name}>
                  <h3>{name}</h3>
                  <Icon size={30} strokeWidth={1.5} aria-hidden="true" />
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="landing-workspace">
          <div className="landing-wrap workspace-story">
            <div className="landing-section-heading">
              <h2>Build once. Run it again.</h2>
              <p>Use the same project for the next report, message, or research request.</p>
            </div>
            <ul className="workspace-feature-grid">
              <li>
                <h3>Visual Editor</h3>
                <p>Inspect the whole team, change an agent’s prompt, and save your edits.</p>
                <WorkspaceCanvasPreview />
              </li>
              <li>
                <h3>Live execution</h3>
                <p>Watch active agents and tools light up on the canvas as the workflow runs.</p>
                <div className="workspace-preview-screen workspace-live-preview" aria-label="Sample execution events">
                  <div className="workspace-preview-toolbar"><span>Execution</span><span>Sample run</span></div>
                  <ol>
                    <li className="workspace-task-complete"><CircleCheck size={17} aria-hidden="true" /><del>Coordinator received the request</del></li>
                    <li className="workspace-task-complete"><CircleCheck size={17} aria-hidden="true" /><del>Document Analyst retrieved the brief</del></li>
                    <li className="workspace-task-active"><Play size={16} aria-hidden="true" /><span>Web Researcher is checking sources</span></li>
                  </ol>
                </div>
              </li>
              <li>
                <h3>Project memory</h3>
                <p>The builder can draw on earlier project conversations and relevant passages from uploaded PDFs.</p>
                <div className="workspace-preview-screen workspace-memory-preview" aria-label="Example of retrieved project context">
                  <div className="workspace-preview-toolbar"><span>Retrieved context</span><span>Example</span></div>
                  <div className="workspace-memory-sources">
                    <div><FileText size={17} /><strong>Project brief.pdf</strong><p>Verify current sources and keep the report under one page.</p></div>
                    <div><ScanSearch size={17} /><strong>Earlier conversation</strong><p>Keep the same scope for future runs.</p></div>
                  </div>
                </div>
              </li>
              <li>
                <h3>Execution history</h3>
                <p>Reopen the project to pick up your earlier runs and keep working from the same conversation.</p>
                <div className="workspace-preview-screen">
                  <div className="workspace-preview-toolbar"><span>Execution</span><span>Saved conversation</span></div>
                  <div className="workspace-preview-thread">
                    <ExecutionMessage message={{ role: "user", content: "Run the review with this week’s figures." }} />
                    <ExecutionMessage message={{ role: "assistant", content: "**Review complete.** Total sales rose 12%. The strongest growth came from referrals." }} />
                    <ExecutionMessage message={{ role: "user", content: "Compare referrals with last month, too." }} />
                  </div>
                </div>
              </li>
            </ul>
          </div>
        </section>
        <section className="landing-closing">
          <div className="landing-wrap landing-bottom"><div>
            <h2>Put your next idea to work.</h2>
            <StartButton signedIn={signedIn} />
          </div></div>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="landing-wrap landing-footer-inner">
          <div><Brand /><p>A workspace for building and running AI agent teams.</p></div>
          <a className="landing-footer-top" href="#top">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
