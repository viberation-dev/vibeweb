"use client";

import { IconBrandGithub, IconDownload, IconExternalLink } from "@tabler/icons-react";
import { useState } from "react";

import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import { buttonVariants } from "@/components/ui/button";
import type { SkillSource } from "@/lib/skill-facts";
import {
  agentInstallCommand,
  agentInstallPrompt,
  cliInstallPath,
  SKILL_AGENTS,
  type SkillAgent,
} from "@/lib/skill-taxonomy";
import { cn } from "@/lib/utils";

/** Widened from the `as const` literal so optional fields such as `note` read as optional. */
const AGENTS: readonly SkillAgent[] = SKILL_AGENTS;

const SCOPES = [
  { everywhere: false, label: "This project" },
  { everywhere: true, label: "All projects" },
] as const;

type Props = {
  source: SkillSource;
  /** The install command with no agent named, for a skill that works in none of ours. */
  command: string | null;
  /** Agents staff marked as not supported (`tools.skill_agents_excluded`). */
  agentsExcluded: readonly string[];
  /** Where the skill's files come from as a download: our ZIP, or GitHub. */
  download: { href: string; zip: boolean };
};

/**
 * How to install a skill (VIB-132; 2026-12 redesign): pick an agent and a
 * scope, copy the command. A chat app has no command, so it gets its upload
 * steps and the files instead. The server renders the first supported agent,
 * so a working command is on the page before any JavaScript.
 */
export function SkillInstall({ source, command: anyAgentCommand, agentsExcluded, download }: Props) {
  const supported = AGENTS.filter((agent) => !agentsExcluded.includes(agent.id));
  const [agentId, setAgentId] = useState(supported[0]?.id);
  const [everywhere, setEverywhere] = useState(false);

  const agent = supported.find((a) => a.id === agentId);
  const command = !agent
    ? anyAgentCommand
    : agent.kind === "folder"
      ? agentInstallCommand(source, agent.cliAgent, everywhere)
      : null;
  const prompt = agent?.kind === "folder" ? agentInstallPrompt(source, agent, everywhere) : null;

  const files = (
    <a
      href={download.href}
      {...(download.zip ? { download: true } : { target: "_blank", rel: "noopener" })}
      className={buttonVariants({
        variant: command ? "secondary" : "default",
        className: "w-full rounded-chip",
      })}
    >
      {download.zip ? <IconDownload aria-hidden /> : <IconBrandGithub aria-hidden />}
      {download.zip ? "Download skill (.zip)" : "Get the files on GitHub"}
    </a>
  );

  // Plain selectable text, so copying works without JavaScript too.
  const commandText = command ? (
    <code className="bg-secondary border-border block rounded-control border p-3 font-mono text-xs leading-relaxed [overflow-wrap:anywhere]">
      {command}
    </code>
  ) : null;
  // Remounted per command, so "Copied" never sits on one that was not.
  const copyCommand = command ? (
    <CopyButton
      key={command}
      text={command}
      label="Copy install command"
      variant="default"
      className="h-10 w-full rounded-chip text-sm font-semibold"
    />
  ) : null;

  if (!agent) {
    return (
      <div className="flex flex-col gap-2">
        {commandText}
        {copyCommand}
        {files}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="install-agent" className="text-xs font-medium">
          Your agent
        </label>
        <select
          id="install-agent"
          value={agent.id}
          onChange={(event) => setAgentId(event.target.value)}
          className="border-border bg-secondary hover:border-primary focus-visible:border-primary focus-visible:ring-ring h-10 w-full cursor-pointer rounded-control border px-3 text-base transition-colors focus-visible:ring-3 focus-visible:outline-none md:text-sm"
        >
          {AGENTS.map((option) => {
            const excluded = agentsExcluded.includes(option.id);
            return (
              <option key={option.id} value={option.id} disabled={excluded}>
                {option.label}
                {excluded ? " (not supported)" : ""}
              </option>
            );
          })}
        </select>
      </div>

      {agent.kind === "folder" && prompt ? (
        <>
          <div role="group" aria-labelledby="install-scope" className="flex flex-col gap-1.5">
            <span id="install-scope" className="text-xs font-medium">
              Install for
            </span>
            <div className="grid grid-cols-2 gap-1">
              {SCOPES.map((scope) => (
                <button
                  key={scope.label}
                  type="button"
                  aria-pressed={everywhere === scope.everywhere}
                  onClick={() => setEverywhere(scope.everywhere)}
                  className={cn(
                    "focus-visible:ring-ring h-9 cursor-pointer rounded-control border px-2 text-xs font-medium transition-colors focus-visible:ring-3 focus-visible:outline-none md:h-8",
                    everywhere === scope.everywhere
                      ? "border-primary bg-primary/10 text-primary-ink"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground hover:border-primary",
                  )}
                >
                  {scope.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            {commandText}
            <p className="text-muted-foreground text-xs">
              Saves to{" "}
              <code className="font-mono [overflow-wrap:anywhere]">
                {cliInstallPath(agent, everywhere)}
              </code>
            </p>
          </div>

          <div className="flex flex-col gap-2">
            {copyCommand}
            <CopyButton
              key={`${agent.id}-${everywhere}`}
              text={prompt}
              label={`Copy a prompt for ${agent.label}`}
              className="h-9 w-full rounded-chip text-sm"
            />
            {files}
            <details className="text-xs">
              <summary className="text-muted-foreground hover:text-foreground cursor-pointer">Read the prompt first</summary>
              <p className="bg-secondary border-border mt-2 rounded-control border p-3 leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">
                {prompt}
              </p>
            </details>
          </div>
        </>
      ) : agent.kind === "upload" ? (
        <>
          <ol className="text-muted-foreground flex list-decimal flex-col gap-1.5 pl-5 text-sm">
            {download.zip ? null : (
              <li>Download the skill&apos;s folder from GitHub and zip it, with the folder at the top.</li>
            )}
            {agent.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {files}
        </>
      ) : null}

      <div className="text-muted-foreground flex flex-col gap-1.5 text-xs">
        {agent.note ? <p>{agent.note}</p> : null}
        <a
          href={agent.docs}
          target="_blank"
          rel="noopener"
          className="hover:text-foreground inline-flex items-center gap-1 self-start underline-offset-4 hover:underline"
        >
          {agent.label} skills docs
          <IconExternalLink aria-hidden className="size-3.5" />
        </a>
      </div>
    </div>
  );
}
