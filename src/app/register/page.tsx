import Link from "next/link";

export default function RegisterPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <Link href="/" className="text-lg text-neutral-600 hover:underline">
        ← 처음으로
      </Link>

      <h1 className="mt-6 text-4xl font-bold">시니어 프로필 등록</h1>
      <p className="mt-4 text-xl text-neutral-700">
        아래 정보를 입력하시면 자동으로 일자리를 추천해 드립니다.
      </p>

      <form className="mt-10 flex flex-col gap-6">
        <label className="flex flex-col gap-2">
          <span className="text-lg font-semibold">이름</span>
          <input
            type="text"
            name="name"
            disabled
            placeholder="예: 김상우"
            className="rounded-xl border-2 border-neutral-300 px-4 py-3 text-lg disabled:bg-neutral-50"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-lg font-semibold">지역</span>
          <input
            type="text"
            name="region"
            disabled
            placeholder="예: 서울 강남구"
            className="rounded-xl border-2 border-neutral-300 px-4 py-3 text-lg disabled:bg-neutral-50"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-lg font-semibold">희망 직종</span>
          <input
            type="text"
            name="desired_job"
            disabled
            placeholder="예: 사무 보조"
            className="rounded-xl border-2 border-neutral-300 px-4 py-3 text-lg disabled:bg-neutral-50"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-lg font-semibold">경력 (년)</span>
          <input
            type="number"
            name="career_years"
            disabled
            placeholder="0"
            className="rounded-xl border-2 border-neutral-300 px-4 py-3 text-lg disabled:bg-neutral-50"
          />
        </label>

        <button
          type="button"
          disabled
          className="mt-4 rounded-xl bg-neutral-900 px-6 py-4 text-xl font-semibold text-white disabled:bg-neutral-400"
        >
          등록하기 (다음 단계에서 활성화)
        </button>
      </form>
    </main>
  );
}
