"use client";

import { useState } from "react";
import { BarChart3, Bot, Check, FileSpreadsheet, FileText, Globe, Mail, MessageSquare, Search, ShieldCheck, Building2, Activity, type LucideIcon } from "lucide-react";

type Agent = { name: string; task: string; icon: LucideIcon; children?: Agent[] };
type Example = {
  title: string;
  structure: string;
  icon: LucideIcon;
  prompt: string;
  root: Agent;
  result: string;
  approval?: string;
};

const examples: Example[] = [
  {
    title: "Vendor due diligence",
    structure: "Three workstreams with evidence checks",
    icon: Building2,
    prompt: "Review the vendor’s proposal and security questionnaire. Cross-check public claims, flag risks and missing evidence, then draft a decision brief for procurement.",
    root: {
      icon: Bot, name: "Procurement Lead", task: "Combine findings into a decision brief",
      children: [
        {
          icon: Search, name: "Evidence Lead", task: "Verify vendor claims",
          children: [
            { icon: FileText, name: "PDF Reviewer", task: "Extract commitments" },
            { icon: Globe, name: "Web Researcher", task: "Find independent sources" },
          ],
        },
        { icon: ShieldCheck, name: "Risk Analyst", task: "Flag gaps and dependencies" },
        { icon: FileText, name: "Brief Writer", task: "Summarize findings and open questions" },
      ],
    },
    result: "Vendor decision brief with cited findings",
  },
  {
    title: "Finance close",
    structure: "Three workstreams with two delegated checks",
    icon: BarChart3,
    prompt: "Use the supplied monthly figures to reconcile department totals, explain material variances, and prepare a close report and leadership email.",
    root: {
      icon: Bot, name: "Close Coordinator", task: "Consolidate the close package",
      children: [
        {
          icon: BarChart3, name: "Reconciliation Lead", task: "Check departmental totals",
          children: [{ icon: Search, name: "Variance Analyst", task: "Flag material changes" }],
        },
        {
          icon: FileSpreadsheet, name: "Report Lead", task: "Prepare the close report",
          children: [{ icon: FileText, name: "Quality Reviewer", task: "Cross-check figures" }],
        },
        { icon: Mail, name: "Communications Agent", task: "Draft a leadership summary" },
      ],
    },
    result: "Reconciled close report and leadership draft",
    approval: "Review before creating the sheet or sending email",
  },
  {
    title: "Incident follow-up",
    structure: "Three workstreams with delegated investigation",
    icon: Activity,
    prompt: "Read the incident notes and runbook. Reconstruct the timeline, identify recovery gaps, and draft an internal update with follow-up actions for review.",
    root: {
      icon: Bot, name: "Incident Coordinator", task: "Combine evidence and follow-up actions",
      children: [
        { icon: FileText, name: "Timeline Analyst", task: "Reconstruct events from notes" },
        {
          icon: ShieldCheck, name: "Recovery Lead", task: "Review response against the runbook",
          children: [
            { icon: Search, name: "Gap Reviewer", task: "Find missed steps" },
            { icon: FileText, name: "Action Planner", task: "Draft next steps" },
          ],
        },
        { icon: Mail, name: "Update Writer", task: "Draft internal communication" },
      ],
    },
    result: "Incident summary, recovery gaps, and action list",
    approval: "Review the draft before sending",
  },
];

function AgentBranch({ agent, root = false }: { agent: Agent; root?: boolean }) {
  const { icon: Icon, name, task, children } = agent;
  return (
    <div className="demo-agent-branch">
      <div className="demo-agent-stem" aria-hidden="true" />
      <div className={root ? "demo-manager" : "demo-worker"}>
        <span className="demo-worker-icon"><Icon size={17} aria-hidden="true" /></span>
        <div><strong>{name}</strong><small>{task}</small></div>
      </div>
      {children && (
        <>
          <div className="demo-agent-stem" aria-hidden="true" />
          <div className="demo-agent-children" data-count={children.length}>
            {children.map((child) => <AgentBranch key={child.name} agent={child} />)}
          </div>
        </>
      )}
    </div>
  );
}

export default function WorkflowDemo() {
  const [current, setCurrent] = useState(0);
  const example = examples[current];

  return (
    <div className="demo-window">
      <div className="demo-titlebar"><span>Workflow canvas</span><span>{example.structure}</span></div>
      <div className="demo-switcher" role="group" aria-label="Workflow examples">
        {examples.map(({ icon: Icon, title }, index) => (
          <button type="button" aria-pressed={index === current} key={title} onClick={() => setCurrent(index)}>
            <Icon size={14} aria-hidden="true" />{title}
          </button>
        ))}
      </div>
      <div className="demo-canvas-stack" aria-live="polite">
        {examples.map((item, index) => (
          <div key={item.title} className="demo-canvas" data-active={index === current} aria-hidden={index !== current}>
            <div className="demo-prompt"><MessageSquare size={16} aria-hidden="true" /> <span>“{item.prompt}”</span></div>
            <AgentBranch agent={item.root} root />
            <div className="demo-result">
              <Check size={15} aria-hidden="true" />
              <span><strong>{item.result}</strong>{item.approval && <small><ShieldCheck size={12} aria-hidden="true" />{item.approval}</small>}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
