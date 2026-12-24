import { IconCircleCheck, IconCircleDot, IconLoader2 } from "@tabler/icons-react";

/** The pill at the top right of a settings area. */
export function SaveStatus({ pending, unsaved }: { pending: boolean; unsaved: boolean }) {
  return (
    <span
      role="status"
      className="bg-card text-muted-foreground inline-flex h-7 items-center gap-1.5 rounded-chip border px-3 text-xs font-medium [&_svg]:size-4"
    >
      {pending ? (
        <>
          <IconLoader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
          Saving…
        </>
      ) : unsaved ? (
        <>
          <IconCircleDot aria-hidden className="text-primary" />
          Unsaved changes
        </>
      ) : (
        <>
          <IconCircleCheck aria-hidden className="text-success" />
          All changes saved
        </>
      )}
    </span>
  );
}
