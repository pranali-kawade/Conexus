import { ArrowRight, Bot, Check, FileText, GitBranch, MessageSquare, Play, Search, ShieldCheck } from "lucide-react";

export default function WorkflowWalkthrough() {
  return (
    <ol className="workflow-sequence">
      <li>
        <div className="sequence-track"><span><MessageSquare size={23} /></span><ArrowRight size={18} aria-hidden="true" /></div>
        <h3>Describe the job</h3>
        <p>Give Conexus a goal and any constraints in plain English.</p>
        <div className="stage-art">
          <blockquote>“Read the brief, check two current sources, and write a one-page summary.”</blockquote>
          <div className="stage-chip"><FileText size={14} /> Project brief</div>
        </div>
      </li>
      <li>
        <div className="sequence-track"><span><GitBranch size={23} /></span><ArrowRight size={18} aria-hidden="true" /></div>
        <h3>Shape the team</h3>
        <p>Conexus assigns roles and tools. Edit them on the canvas before saving.</p>
        <div className="stage-art stage-team">
          <div className="stage-chip"><Bot size={14} /> Coordinator</div>
          <span className="stage-team-line" aria-hidden="true" />
          <div><span className="stage-chip"><Search size={14} /> Researcher</span><span className="stage-chip"><FileText size={14} /> Writer</span></div>
        </div>
      </li>
      <li>
        <div className="sequence-track"><span><Play size={23} /></span><ArrowRight size={18} aria-hidden="true" /></div>
        <h3>Follow the run</h3>
        <p>The coordinator delegates work. Active agents and tools light up on the canvas.</p>
        <div className="stage-art stage-run">
          <div><Check size={15} /> Read the brief</div>
          <div><Check size={15} /> Check sources</div>
          <div><Play size={14} /> Draft the summary</div>
        </div>
      </li>
      <li>
        <div className="sequence-track"><span><ShieldCheck size={23} /></span></div>
        <h3>Review the result</h3>
        <p>Read the combined answer. Review supported write actions before they happen.</p>
        <div className="stage-art stage-output">
          <div className="stage-chip"><FileText size={15} /> Research summary</div>
          <div className="stage-output-lines" aria-hidden="true"><i /><i /><i /></div>
          <strong>Key findings · Sources</strong>
        </div>
      </li>
    </ol>
  );
}
