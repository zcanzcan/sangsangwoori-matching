"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase, type Job, type Match, type Senior } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type MatchWithJob = Match & { jobs: Job | null };

export default function RecommendationsClient() {
  const params = useSearchParams();
  const seniorId = params.get("senior_id");

  const [senior, setSenior] = useState<Senior | null>(null);
  const [rows, setRows] = useState<MatchWithJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!seniorId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const [{ data: s }, { data: m }] = await Promise.all([
        supabase.from("seniors").select("*").eq("id", seniorId).maybeSingle(),
        supabase
          .from("matches")
          .select("*, jobs(*)")
          .eq("senior_id", seniorId)
          .order("score", { ascending: false }),
      ]);
      if (cancelled) return;
      setSenior((s as Senior | null) ?? null);
      setRows(((m as unknown) as MatchWithJob[]) ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [seniorId]);

  if (!seniorId) {
    return (
      <div className="mt-10 rounded-2xl border-2 border-amber-400 bg-amber-50 px-6 py-8 text-lg text-amber-900">
        시니어가 지정되지 않았습니다. URL에 <code>?senior_id=...</code>를 붙이거나
        담당자 대시보드의 "상세 보기" 버튼으로 들어와 주세요.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mt-10 rounded-2xl border-2 border-dashed border-neutral-300 px-6 py-16 text-center text-lg text-neutral-500">
        불러오는 중...
      </div>
    );
  }

  const meaningful = rows.filter((r) => r.score > 0);

  return (
    <>
      {senior && (
        <div className="mt-8 rounded-2xl border-2 border-neutral-900 bg-neutral-50 px-6 py-4 text-lg">
          <span className="font-semibold">{senior.name}</span>
          <span className="text-neutral-600">
            {" "}· {senior.region} · 희망 {senior.desired_job} · 경력 {senior.career_years}년
          </span>
        </div>
      )}

      {meaningful.length === 0 ? (
        <div className="mt-10 rounded-2xl border-2 border-amber-400 bg-amber-50 px-6 py-12 text-center text-xl font-medium text-amber-900">
          현재 매칭되는 일자리가 없습니다.
        </div>
      ) : (
        <ul className="mt-8 flex flex-col gap-4">
          {meaningful.map((r) => (
            <li key={r.id}>
              <Card className="border-2 border-neutral-900">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <CardTitle className="text-2xl">
                      {r.jobs?.title ?? "(삭제된 일자리)"}
                    </CardTitle>
                    <ScoreBadge score={r.score} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-3 text-lg text-neutral-700">
                    {r.jobs && (
                      <>
                        <span className="rounded-full border border-neutral-300 px-3 py-1">
                          지역: {r.jobs.region}
                        </span>
                        <span className="rounded-full border border-neutral-300 px-3 py-1">
                          직종: {r.jobs.job_type}
                        </span>
                        <span className="rounded-full border border-neutral-300 px-3 py-1">
                          요구 경력: {r.jobs.required_career}년
                        </span>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const cls =
    score >= 6
      ? "border-amber-400 bg-amber-100 text-amber-900"
      : score >= 4
        ? "border-green-500 bg-green-50 text-green-900"
        : "border-neutral-300 bg-neutral-100 text-neutral-700";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border-2 px-4 py-1 text-lg font-bold ${cls}`}
    >
      {score}점
    </span>
  );
}
