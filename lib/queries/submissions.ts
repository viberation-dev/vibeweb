import type { SupabaseClient } from "@supabase/supabase-js";

import type { Submission, SubmissionKind, SubmissionStatus } from "@/lib/submissions";
import type { SkillSubmissionInput } from "@/lib/validation/skill-submission";
import type { Database, Tables, TablesInsert, TablesUpdate } from "@/types/supabase";

type Client = SupabaseClient<Database>;

/** Open to visitors. Returns nothing: only staff can read a submission. */
export async function createSkillSubmission(
  client: Client,
  submission: SkillSubmissionInput,
): Promise<void> {
  const { error } = await client.from("skill_submissions").insert(submission);
  if (error) throw new Error(`createSkillSubmission: ${error.message}`);
}

/** Open to visitors, like createSkillSubmission. */
export async function createToolSubmission(
  client: Client,
  submission: Pick<
    TablesInsert<"tool_submissions">,
    "name" | "url" | "category" | "pricing" | "description" | "email"
  >,
): Promise<void> {
  const { error } = await client.from("tool_submissions").insert(submission);
  if (error) throw new Error(`createToolSubmission: ${error.message}`);
}

/** The columns both tables have. */
const shared = (row: Tables<"tool_submissions"> | Tables<"skill_submissions">) => ({
  id: row.id,
  createdAt: row.created_at,
  // Held to these values by a check constraint.
  status: row.status as SubmissionStatus,
  name: row.name,
  url: row.url,
  category: row.category,
  description: row.description,
  email: row.email,
  note: row.note,
  decidedAt: row.decided_at,
  toolId: row.tool_id,
});

const fromTool = (row: Tables<"tool_submissions">): Submission => ({
  ...shared(row),
  kind: "tool",
  terms: row.pricing,
  agents: [],
  manifest: null,
});

const fromSkill = (row: Tables<"skill_submissions">): Submission => ({
  ...shared(row),
  kind: "skill",
  terms: row.license,
  agents: row.agents,
  manifest: row.manifest,
});

/** The most rows the API returns at once. */
const PAGE = 1000;

/** Every row, a page at a time: one request would stop at PAGE without saying so. */
async function allRows<Row>(
  page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: { message: string } | null }>,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(`listSubmissions: ${error.message}`);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) return rows;
  }
}

/** Tools and skills together, newest first. Staff only, by RLS. */
export async function listSubmissions(
  client: Client,
  status?: SubmissionStatus,
): Promise<Submission[]> {
  const newest = { ascending: false } as const;
  const [tools, skills] = await Promise.all([
    allRows((from, to) => {
      const rows = client.from("tool_submissions").select("*");
      return (status ? rows.eq("status", status) : rows).order("created_at", newest).order("id").range(from, to);
    }),
    allRows((from, to) => {
      const rows = client.from("skill_submissions").select("*");
      return (status ? rows.eq("status", status) : rows).order("created_at", newest).order("id").range(from, to);
    }),
  ]);

  return [...tools.map(fromTool), ...skills.map(fromSkill)].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** One submission, or null when it does not exist. */
export async function getSubmission(
  client: Client,
  kind: SubmissionKind,
  id: string,
): Promise<Submission | null> {
  if (kind === "tool") {
    const { data, error } = await client.from("tool_submissions").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(`getSubmission: ${error.message}`);
    return data && fromTool(data);
  }
  const { data, error } = await client.from("skill_submissions").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`getSubmission: ${error.message}`);
  return data && fromSkill(data);
}

/**
 * Moves a submission along. False when nothing changed, because it is gone or
 * already approved: an approved one has a listing, so it is never reopened.
 */
export async function updateSubmission(
  client: Client,
  kind: SubmissionKind,
  id: string,
  values: Pick<TablesUpdate<"tool_submissions">, "note" | "tool_id"> & { status: SubmissionStatus },
): Promise<boolean> {
  const decided = values.status === "approved" || values.status === "declined";
  const { data, error } = await client
    .from(kind === "tool" ? "tool_submissions" : "skill_submissions")
    .update({ ...values, decided_at: decided ? new Date().toISOString() : null })
    .eq("id", id)
    .neq("status", "approved")
    .select("id");
  if (error) throw new Error(`updateSubmission: ${error.message}`);
  return data.length > 0;
}
