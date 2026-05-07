import { createClient } from "@supabase/supabase-js";

export type Senior = {
  id: string;
  name: string;
  region: string;
  desired_job: string;
  career_years: number;
  created_at: string;
};

export type Job = {
  id: string;
  title: string;
  region: string;
  job_type: string;
  required_career: number;
  created_at: string;
};

export type MatchStatus = "pending" | "assigned" | "done";

export type Match = {
  id: string;
  senior_id: string;
  job_id: string;
  score: number;
  status: MatchStatus;
  created_at: string;
};

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

export function calcScore(
  s: Pick<Senior, "region" | "desired_job" | "career_years">,
  j: Pick<Job, "region" | "job_type" | "required_career">,
): number {
  return (
    (s.region === j.region ? 3 : 0) +
    (s.desired_job === j.job_type ? 2 : 0) +
    (s.career_years >= j.required_career ? 1 : 0)
  );
}
