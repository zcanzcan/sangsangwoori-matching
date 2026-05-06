import Link from "next/link";

const sections = [
  { key: "unmatched", title: "미매칭", hint: "아직 매칭이 시도되지 않은 시니어" },
  { key: "pending", title: "매칭 대기", hint: "추천만 된 상태, 배정 전" },
  { key: "assigned", title: "배정 완료", hint: "일자리에 배정된 매칭" },
];

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <Link href="/" className="text-lg text-neutral-600 hover:underline">
        ← 처음으로
      </Link>

      <h1 className="mt-6 text-4xl font-bold">담당자 대시보드</h1>
      <p className="mt-4 text-xl text-neutral-700">
        미매칭 · 매칭 대기 · 배정 완료 상태를 한눈에 봅니다.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {sections.map((s) => (
          <section
            key={s.key}
            className="rounded-2xl border-2 border-neutral-900 px-5 py-6"
          >
            <h2 className="text-2xl font-semibold">{s.title}</h2>
            <p className="mt-2 text-base text-neutral-600">{s.hint}</p>
            <div className="mt-6 h-40 rounded-xl border-2 border-dashed border-neutral-300" />
          </section>
        ))}
      </div>
    </main>
  );
}
