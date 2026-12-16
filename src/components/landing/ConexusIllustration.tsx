import { ArrowDown, Bot, GitBranch, MessageSquare, Play } from "lucide-react";

const agents = ["Agent A", "Agent B", "Agent C"];

export default function ConexusIllustration() {
  return (
    <figure className="orchestration-figure" aria-label="Conexus turns a plain-English request into an editable workflow and runs the agent team.">
      <div className="architecture-request"><MessageSquare size={17} aria-hidden="true" /> Plain-English request</div>
      <ArrowDown size={18} aria-hidden="true" />
      <div className="architecture-builder"><Bot size={17} aria-hidden="true" /> Conexus Workflow Builder</div>
      <ArrowDown size={18} aria-hidden="true" />
      <div className="architecture-editor">
        <span className="architecture-editor-title"><GitBranch size={15} aria-hidden="true" /> Visual Editor</span>
        <div className="architecture-coordinator"><Bot size={20} aria-hidden="true" /> Coordinator agent</div>
        <svg className="architecture-connectors" viewBox="0 0 600 82" preserveAspectRatio="none" aria-hidden="true" fill="none">
          <path d="M291 1 C266 27 133 29 102 76 M300 1 Q297 38 300 76 M309 1 C343 27 464 31 498 76" />
          <path d="m99 62 3 14 14-5 m176-5 8 10 7-10 m178 4 13 6 1-14" />
          <path className="sketch-echo" d="M287 2 C254 24 127 33 98 73 M302 0 Q302 40 303 73 M312 3 C349 23 471 32 502 74 M95 61 L99 74 115 68 M291 64 L303 74 310 66 M488 67 L501 74 504 60" />
        </svg>
        <ul className="architecture-agents">
          {agents.map((name) => (
            <li key={name}><div className="architecture-node"><Bot size={19} aria-hidden="true" />{name}</div></li>
          ))}
        </ul>
      </div>
      <ArrowDown size={18} aria-hidden="true" />
      <figcaption className="architecture-result"><Play size={16} aria-hidden="true" /><strong>Execution</strong><span>Combined result</span></figcaption>
    </figure>
  );
}
