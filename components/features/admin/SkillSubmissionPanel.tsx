import { Panel } from "@/components/ui/panel";
import type { SkillSubmission } from "@/lib/queries/skill-submissions";
import { parseSkillFrontmatter } from "@/lib/skill-md";
import { timeAgo } from "@/lib/time-ago";

/** What a visitor sent, above the listing form it fills in. */
export function SkillSubmissionPanel({ submission }: { submission: SkillSubmission }) {
  const { url, license, email, manifest, created_at } = submission;
  const tools = manifest ? parseSkillFrontmatter(manifest).allowedTools : null;

  return (
    <Panel className="space-y-4">
      <div>
        <h2 className="font-heading text-lg font-semibold tracking-tight">What was submitted</h2>
        <p className="text-muted-foreground text-sm">
          Sent {timeAgo(created_at)} by a visitor, and not checked. Read the SKILL.md at the
          link before you list it. Saving the form below publishes the skill.
        </p>
      </div>
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[8rem_minmax(0,1fr)]">
        <dt className="text-muted-foreground">Link</dt>
        <dd>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="text-primary break-all hover:underline"
          >
            {url}
          </a>
        </dd>
        <dt className="text-muted-foreground">License</dt>
        <dd>{license}</dd>
        <dt className="text-muted-foreground">Asks to use</dt>
        <dd className="break-words">
          {tools ? tools.join(", ") || "No tools" : "Not stated in what they pasted"}
        </dd>
        <dt className="text-muted-foreground">Reply to</dt>
        <dd className="break-all">
          {email ? (
            <a href={`mailto:${encodeURIComponent(email)}`} className="text-primary hover:underline">
              {email}
            </a>
          ) : (
            "No email given"
          )}
        </dd>
      </dl>
      {manifest ? (
        <pre className="bg-card max-h-72 overflow-auto rounded-xl border p-3 font-mono text-xs whitespace-pre-wrap">
          {manifest}
        </pre>
      ) : null}
    </Panel>
  );
}
