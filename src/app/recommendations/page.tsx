import Link from "next/link";
import { Suspense } from "react";
import RecommendationsClient from "./_components/RecommendationsClient";

export default function RecommendationsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link href="/" className="text-lg text-neutral-600 hover:underline">
        ← 처음으로
      </Link>

      <h1 className="mt-6 text-4xl font-bold">자동 매칭 추천</h1>
      <p className="mt-4 text-xl text-neutral-700">
        규칙 기반 점수가 높은 순서로 추천 일자리를 보여 드립니다.
      </p>

      <Suspense
        fallback={
          <div className="mt-10 rounded-2xl border-2 border-dashed border-neutral-300 px-6 py-16 text-center text-lg text-neutral-500">
            불러오는 중...
          </div>
        }
      >
        <RecommendationsClient />
      </Suspense>
    </main>
  );
}
