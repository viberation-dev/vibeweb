import type { SupabaseClient } from "@supabase/supabase-js";

import type { SkillSubmissionInput } from "@/lib/validation/skill-submission";
import type { Database, Tables } from "@/types/supabase";

export type SkillSubmission = Tables<"skill_submissions">;

type Client = SupabaseClient<Database>;

/** Open to visitors. Returns nothing: only staff can read a submission. */
export async function createSkillSubmission(
  client: Client,
  submission: SkillSubmissionInput,
): Promise<void> {
  const { error } = await client.from("skill_submissions").insert(submission);
  if (error) throw new Error(`createSkillSubmission: ${error.message}`);
}

/** Submissions waiting for a decision, newest first. Staff only, by RLS. */
export async function listPendingSkillSubmissions(client: Client): Promise<SkillSubmission[]> {
  const { data, error } = await client
    .from("skill_submissions")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`listPendingSkillSubmissions: ${error.message}`);
  return data;
}

/** One submission, or null when it does not exist or was already decided. */
export async function getPendingSkillSubmission(
  client: Client,
  id: string,
): Promise<SkillSubmission | null> {
  const { data, error } = await client
    .from("skill_submissions")
    .select("*")
    .eq("id", id)
    .eq("status", "pending")
    .maybeSingle();
  if (error) throw new Error(`getPendingSkillSubmission: ${error.message}`);
  return data;
}

export async function decideSkillSubmission(
  client: Client,
  id: string,
  status: "pending" | "approved" | "declined",
): Promise<void> {
  const { error } = await client.from("skill_submissions").update({ status }).eq("id", id);
  if (error) throw new Error(`decideSkillSubmission: ${error.message}`);
}
