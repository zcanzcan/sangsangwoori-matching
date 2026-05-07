"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  supabase,
  calcScore,
  type Job,
  type Match,
  type Senior,
} from "@/lib/supabase";
import { REGIONS, JOB_TYPES } from "@/lib/constants";

type Bucket = "unmatched" | "pending" | "assigned";

type SeniorView = Senior & {
  maxScore: number;
  bucket: Bucket;
};

const emptyJobForm = {
  title: "",
  region: "",
  job_type: "",
  required_career: "0",
};

export default function AdminPage() {
  const [seniors, setSeniors] = useState<Senior[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [jobForm, setJobForm] = useState(emptyJobForm);
  const [submitting, setSubmitting] = useState(false);

  async function reload() {
    const [s, j, m] = await Promise.all([
      supabase.from("seniors").select("*").order("created_at", { ascending: false }),
      supabase.from("jobs").select("*").order("created_at", { ascending: false }),
      supabase.from("matches").select("*"),
    ]);
    setSeniors((s.data as Senior[]) ?? []);
    setJobs((j.data as Job[]) ?? []);
    setMatches((m.data as Match[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    reload();
  }, []);

  const seniorsView: SeniorView[] = useMemo(() => {
    return seniors.map((s) => {
      const sm = matches.filter((m) => m.senior_id === s.id);
      const maxScore = sm.length ? Math.max(...sm.map((m) => m.score)) : 0;
      const hasAssigned = sm.some(
        (m) => m.status === "assigned" || m.status === "done",
      );
      const hasPending = sm.some((m) => m.score > 0 && m.status === "pending");
      const bucket: Bucket = hasAssigned
        ? "assigned"
        : maxScore === 0 || !hasPending
          ? "unmatched"
          : "pending";
      return { ...s, maxScore, bucket };
    });
  }, [seniors, matches]);

  const counts = useMemo(
    () => ({
      unmatched: seniorsView.filter((s) => s.bucket === "unmatched").length,
      pending: seniorsView.filter((s) => s.bucket === "pending").length,
      assigned: seniorsView.filter((s) => s.bucket === "assigned").length,
    }),
    [seniorsView],
  );

  async function handleAddJob(ev: FormEvent) {
    ev.preventDefault();
    if (!jobForm.title.trim() || !jobForm.region || !jobForm.job_type) return;
    setSubmitting(true);

    const { data: job, error } = await supabase
      .from("jobs")
      .insert({
        title: jobForm.title.trim(),
        region: jobForm.region,
        job_type: jobForm.job_type,
        required_career: Number(jobForm.required_career || 0),
      })
      .select()
      .single();

    if (!error && job) {
      const { error: rpcErr } = await supabase.rpc("recompute_matches_for_job", {
        p_job_id: (job as Job).id,
      });
      if (rpcErr) {
        const { data: ss } = await supabase.from("seniors").select("*");
        await supabase.from("matches").delete().eq("job_id", (job as Job).id);
        if (ss && ss.length > 0) {
          await supabase.from("matches").insert(
            ss.map((s: Senior) => ({
              senior_id: s.id,
              job_id: (job as Job).id,
              score: calcScore(s, job as Job),
              status: "pending",
            })),
          );
        }
      }
      setJobForm(emptyJobForm);
      await reload();
    }
    setSubmitting(false);
  }

  async function handleDeleteJob(id: string) {
    if (!confirm("이 일자리를 삭제하시겠습니까? 관련 매칭도 함께 삭제됩니다.")) return;
    await supabase.from("jobs").delete().eq("id", id);
    await reload();
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <Link href="/" className="text-lg text-neutral-600 hover:underline">
        ← 처음으로
      </Link>

      <h1 className="mt-6 text-4xl font-bold">담당자 대시보드</h1>
      <p className="mt-4 text-xl text-neutral-700">
        시니어 매칭 현황과 일자리를 한곳에서 관리합니다.
      </p>

      <section className="mt-10 grid gap-6 md:grid-cols-3">
        <SummaryCard title="미매칭 시니어" count={counts.unmatched} hint="매칭 점수가 0이거나 매칭 대기가 없음" />
        <SummaryCard title="매칭 대기" count={counts.pending} hint="추천만 된 상태" />
        <SummaryCard title="배정 완료" count={counts.assigned} hint="assigned 또는 done 매칭 보유" />
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-bold">일자리 관리</h2>
        <form onSubmit={handleAddJob} className="mt-6 grid gap-4 rounded-2xl border-2 border-neutral-900 p-6 md:grid-cols-2">
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label htmlFor="job-title" className="text-lg font-semibold">공고명</Label>
            <Input
              id="job-title"
              value={jobForm.title}
              onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
              placeholder="예: 강남구 사무실 청소 (주 3회)"
              className="!h-12 text-lg"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="job-region" className="text-lg font-semibold">지역</Label>
            <Select value={jobForm.region} onValueChange={(v) => setJobForm({ ...jobForm, region: v })}>
              <SelectTrigger id="job-region" className="!h-12 w-full text-lg">
                <SelectValue placeholder="지역" />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((r) => (<SelectItem key={r} value={r} className="text-lg">{r}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="job-type" className="text-lg font-semibold">직종</Label>
            <Select value={jobForm.job_type} onValueChange={(v) => setJobForm({ ...jobForm, job_type: v })}>
              <SelectTrigger id="job-type" className="!h-12 w-full text-lg">
                <SelectValue placeholder="직종" />
              </SelectTrigger>
              <SelectContent>
                {JOB_TYPES.map((j) => (<SelectItem key={j} value={j} className="text-lg">{j}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2 md:col-span-2">
            <Label htmlFor="job-career" className="text-lg font-semibold">요구 경력 (년)</Label>
            <Input
              id="job-career"
              type="number"
              min={0}
              value={jobForm.required_career}
              onChange={(e) => setJobForm({ ...jobForm, required_career: e.target.value })}
              className="!h-12 text-lg"
            />
          </div>

          <div className="md:col-span-2">
            <Button type="submit" disabled={submitting} className="h-12 px-8 text-lg font-semibold">
              {submitting ? "추가 중..." : "일자리 추가"}
            </Button>
          </div>
        </form>

        <div className="mt-8 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-base">공고명</TableHead>
                <TableHead className="text-base">지역</TableHead>
                <TableHead className="text-base">직종</TableHead>
                <TableHead className="text-base">요구 경력</TableHead>
                <TableHead className="text-base">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-base text-neutral-500">
                    {loading ? "불러오는 중..." : "등록된 일자리가 없습니다."}
                  </TableCell>
                </TableRow>
              ) : (
                jobs.map((j) => (
                  <TableRow key={j.id}>
                    <TableCell className="text-base font-medium">{j.title}</TableCell>
                    <TableCell className="text-base">{j.region}</TableCell>
                    <TableCell className="text-base">{j.job_type}</TableCell>
                    <TableCell className="text-base">{j.required_career}년</TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        onClick={() => handleDeleteJob(j.id)}
                        className="h-10 text-base"
                      >
                        삭제
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-bold">시니어 목록</h2>
        <div className="mt-6 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-base">이름</TableHead>
                <TableHead className="text-base">지역</TableHead>
                <TableHead className="text-base">희망 직종</TableHead>
                <TableHead className="text-base">최고 점수</TableHead>
                <TableHead className="text-base">상태</TableHead>
                <TableHead className="text-base">상세</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {seniorsView.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-base text-neutral-500">
                    {loading ? "불러오는 중..." : "등록된 시니어가 없습니다."}
                  </TableCell>
                </TableRow>
              ) : (
                seniorsView.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-base font-medium">{s.name}</TableCell>
                    <TableCell className="text-base">{s.region}</TableCell>
                    <TableCell className="text-base">{s.desired_job}</TableCell>
                    <TableCell className="text-base">{s.maxScore}점</TableCell>
                    <TableCell>
                      <BucketBadge bucket={s.bucket} />
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/recommendations?senior_id=${s.id}`}
                        className="inline-flex h-10 items-center rounded-md border-2 border-neutral-900 bg-white px-4 text-base font-semibold hover:bg-neutral-900 hover:text-white"
                      >
                        상세 보기
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </main>
  );
}

function SummaryCard({ title, count, hint }: { title: string; count: number; hint: string }) {
  return (
    <Card className="border-2 border-neutral-900">
      <CardHeader>
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription className="text-base">{hint}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-5xl font-bold">{count}</div>
        <div className="mt-1 text-base text-neutral-500">명</div>
      </CardContent>
    </Card>
  );
}

function BucketBadge({ bucket }: { bucket: Bucket }) {
  const map = {
    unmatched: { label: "미매칭", cls: "bg-neutral-100 text-neutral-700 border-neutral-300" },
    pending: { label: "매칭 대기", cls: "bg-amber-50 text-amber-900 border-amber-400" },
    assigned: { label: "배정 완료", cls: "bg-green-50 text-green-900 border-green-500" },
  } as const;
  const { label, cls } = map[bucket];
  return (
    <span className={`inline-flex items-center rounded-full border-2 px-3 py-1 text-sm font-semibold ${cls}`}>
      {label}
    </span>
  );
}
