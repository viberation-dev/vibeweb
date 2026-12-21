import { setSetupAction } from "@/app/(site)/walkthroughs/[slug]/actions";
import {
  DEPTH_HINTS,
  DEPTH_LABELS,
  OWNER_HINTS,
  OWNER_LABELS,
  TEAM_HINTS,
  TEAM_LABELS,
  type Setup,
  type SetupOptions,
} from "@/lib/walkthrough-setup";

type Props = {
  slug: string;
  stepKey: string;
  setup: Setup;
  options: SetupOptions;
};

/**
 * "How are you doing this?": the reader's way through the walkthrough.
 *
 * A form posting to a Server Action, like the checklist, so it works without
 * JavaScript and the page that comes back is already the right one. Only the
 * questions the walkthrough has content for are asked, and a walkthrough with
 * none renders nothing.
 *
 * Folded shut once it has been seen, because it is answered once and then is
 * in the way; the summary line keeps the current answer visible.
 */
export function WalkthroughSetup({ slug, stepKey, setup, options }: Props) {
  const askDepth = options.depths.length > 1;
  const askTeam = options.teams.length > 1;
  const askOwner = options.owners.length > 1;
  if (!askDepth && !askTeam && !askOwner) return null;

  const current = [
    askOwner ? OWNER_LABELS[setup.owner] : null,
    askTeam ? TEAM_LABELS[setup.team] : null,
    askDepth ? DEPTH_LABELS[setup.depth] : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const groups = [
    askOwner && {
      name: "owner" as const,
      options: options.owners.map((v) => ({ value: v, label: OWNER_LABELS[v], hint: OWNER_HINTS[v] })),
    },
    askTeam && {
      name: "team" as const,
      options: options.teams.map((v) => ({ value: v, label: TEAM_LABELS[v], hint: TEAM_HINTS[v] })),
    },
    askDepth && {
      name: "depth" as const,
      options: options.depths.map((v) => ({ value: v, label: DEPTH_LABELS[v], hint: DEPTH_HINTS[v] })),
    },
  ].filter((g) => g !== false);

  return (
    <details className="group bg-card rounded-xl border lg:absolute lg:inset-x-0 lg:bottom-0 lg:z-20 lg:open:shadow-lg">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-col">
          <span className="text-muted-foreground text-xs">How are you doing this?</span>
          <span className="truncate text-sm font-semibold">{current}</span>
        </span>
        <span className="text-primary bg-muted hover:border-primary shrink-0 rounded-full border px-3 py-1 text-xs font-medium ">
          <span className="group-open:hidden">Change</span>
          <span className="hidden group-open:inline">Done</span>
        </span>
      </summary>

      {/*
        One pill per answer. Each pill is its own small form carrying the full
        setup with that one value swapped in, so a click saves it without
        JavaScript and the page that comes back is already the right one.
      */}
      <div className="flex flex-wrap gap-1.5 border-t px-4 py-3">
        {groups.map((group) =>
          group.options.map((option) => {
            const on = setup[group.name] === option.value;
            return (
              <form key={`${group.name}-${option.value}`} action={setSetupAction}>
                <input type="hidden" name="walkthrough_slug" value={slug} />
                <input type="hidden" name="step_key" value={stepKey} />
                {(["owner", "team", "depth"] as const).map((name) => (
                  <input
                    key={name}
                    type="hidden"
                    name={name}
                    value={name === group.name ? option.value : setup[name]}
                  />
                ))}
                <button
                  type="submit"
                  aria-pressed={on}
                  title={option.hint}
                  className={
                    on
                      ? "bg-primary text-primary-foreground rounded-full px-3 py-1 text-xs font-medium"
                      : "bg-muted text-muted-foreground hover:text-foreground rounded-full px-3 py-1 text-xs font-medium"
                  }
                >
                  {option.label}
                </button>
              </form>
            );
          }),
        )}
      </div>
    </details>
  );
}
