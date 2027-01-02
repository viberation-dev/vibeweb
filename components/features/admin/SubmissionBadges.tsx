import { Badge } from "@/components/ui/badge";
import { KIND_LABELS, STATUS_LABELS, type Submission, type SubmissionStatus } from "@/lib/submissions";

const STATUS_CLASS: Record<SubmissionStatus, string> = {
  pending: "text-muted-foreground",
  needs_info: "bg-primary/10 text-primary-ink",
  approved: "bg-success/15 text-success-ink",
  declined: "bg-destructive/10 text-destructive-ink",
};

export function SubmissionBadges({ kind, status }: Pick<Submission, "kind" | "status">) {
  return (
    <>
      <Badge variant="outline" className="text-muted-foreground font-mono">
        {KIND_LABELS[kind]}
      </Badge>
      <Badge variant="secondary" className={STATUS_CLASS[status]}>
        {STATUS_LABELS[status]}
      </Badge>
    </>
  );
}
