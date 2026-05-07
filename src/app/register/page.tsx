"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { supabase, calcScore, type Job, type Senior } from "@/lib/supabase";
import { REGIONS, JOB_TYPES } from "@/lib/constants";

type FormState = {
  name: string;
  region: string;
  desired_job: string;
  career_years: string;
};

type Errors = Partial<Record<keyof FormState, string>>;

const empty: FormState = { name: "", region: "", desired_job: "", career_years: "0" };

export default function RegisterPage() {
  const [form, setForm] = useState<FormState>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [phase, setPhase] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [usedFallback, setUsedFallback] = useState(false);

  function validate(): boolean {
    const e: Errors = {};
    if (!form.name.trim()) e.name = "이름을 입력해 주세요.";
    if (!form.region) e.region = "지역을 선택해 주세요.";
    if (!form.desired_job) e.desired_job = "희망 직종을 선택해 주세요.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setPhase("submitting");
    setUsedFallback(false);

    const { data: senior, error: insertErr } = await supabase
      .from("seniors")
      .insert({
        name: form.name.trim(),
        region: form.region,
        desired_job: form.desired_job,
        career_years: Number(form.career_years || 0),
      })
      .select()
      .single();

    if (insertErr || !senior) {
      setPhase("error");
      setMessage(`등록 실패: ${insertErr?.message ?? "알 수 없음"}`);
      return;
    }

    const { error: rpcErr } = await supabase.rpc("recompute_matches_for_senior", {
      p_senior_id: senior.id,
    });

    if (rpcErr) {
      const { data: jobs } = await supabase.from("jobs").select("*");
      await supabase.from("matches").delete().eq("senior_id", senior.id);
      if (jobs && jobs.length > 0) {
        await supabase.from("matches").insert(
          jobs.map((j: Job) => ({
            senior_id: senior.id,
            job_id: j.id,
            score: calcScore(senior as Senior, j),
            status: "pending",
          })),
        );
      }
      setUsedFallback(true);
    }

    setPhase("success");
    setMessage(`${(senior as Senior).name}님의 프로필이 등록되었습니다.`);
    setForm(empty);
    setErrors({});
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <Link href="/" className="text-lg text-neutral-600 hover:underline">
        ← 처음으로
      </Link>

      <h1 className="mt-6 text-4xl font-bold">시니어 프로필 등록</h1>
      <p className="mt-4 text-xl text-neutral-700">
        아래 정보를 입력하시면 자동으로 일자리를 추천해 드립니다.
      </p>

      {phase === "success" && (
        <Alert className="mt-8 border-2 border-green-600 bg-green-50">
          <AlertTitle className="text-xl font-bold text-green-800">
            등록이 완료되었습니다
          </AlertTitle>
          <AlertDescription className="text-lg text-green-900">
            {message}
            {usedFallback && (
              <span className="mt-2 block text-base text-green-700">
                (트리거 대신 앱 레이어에서 재계산되었습니다)
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}

      {phase === "error" && (
        <Alert variant="destructive" className="mt-8 border-2">
          <AlertTitle className="text-xl font-bold">등록 실패</AlertTitle>
          <AlertDescription className="text-lg">{message}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-6" noValidate>
        <Field id="name" label="이름" error={errors.name}>
          <Input
            id="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="예: 김상우"
            className="!h-12 text-lg"
          />
        </Field>

        <Field id="region" label="지역" error={errors.region}>
          <Select
            value={form.region}
            onValueChange={(v) => setForm({ ...form, region: v })}
          >
            <SelectTrigger id="region" className="!h-12 w-full text-lg">
              <SelectValue placeholder="지역을 선택해 주세요" />
            </SelectTrigger>
            <SelectContent>
              {REGIONS.map((r) => (
                <SelectItem key={r} value={r} className="text-lg">
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field id="desired_job" label="희망 직종" error={errors.desired_job}>
          <Select
            value={form.desired_job}
            onValueChange={(v) => setForm({ ...form, desired_job: v })}
          >
            <SelectTrigger id="desired_job" className="!h-12 w-full text-lg">
              <SelectValue placeholder="희망 직종을 선택해 주세요" />
            </SelectTrigger>
            <SelectContent>
              {JOB_TYPES.map((j) => (
                <SelectItem key={j} value={j} className="text-lg">
                  {j}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field id="career_years" label="경력 (년)">
          <Input
            id="career_years"
            type="number"
            min={0}
            value={form.career_years}
            onChange={(e) => setForm({ ...form, career_years: e.target.value })}
            placeholder="0"
            className="!h-12 text-lg"
          />
        </Field>

        <Button
          type="submit"
          disabled={phase === "submitting"}
          className="mt-4 h-14 text-xl font-semibold"
        >
          {phase === "submitting" ? "등록 중..." : "등록하기"}
        </Button>
      </form>
    </main>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-lg font-semibold">
        {label}
      </Label>
      {error && (
        <div className="rounded-lg border-2 border-red-600 bg-red-50 px-4 py-2 text-base font-medium text-red-900">
          {error}
        </div>
      )}
      {children}
    </div>
  );
}
