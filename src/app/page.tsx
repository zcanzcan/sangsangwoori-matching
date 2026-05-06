import Link from "next/link";

const links = [
  {
    href: "/register",
    title: "시니어 프로필 등록",
    description: "이름, 지역, 희망 직종, 경력을 입력합니다.",
  },
  {
    href: "/recommendations",
    title: "자동 매칭 추천",
    description: "규칙 기반 점수 순으로 추천 일자리를 봅니다.",
  },
  {
    href: "/admin",
    title: "담당자 대시보드",
    description: "미매칭, 매칭 대기, 배정 완료 현황을 관리합니다.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">상상우리 매칭</h1>
      <p className="mt-4 text-xl text-neutral-700">
        시니어와 일자리를 자동으로 연결합니다.
      </p>

      <nav className="mt-12 flex flex-col gap-4">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="block rounded-2xl border-2 border-neutral-900 bg-white px-6 py-6 transition hover:bg-neutral-900 hover:text-white"
          >
            <div className="text-2xl font-semibold">{link.title}</div>
            <div className="mt-2 text-lg text-neutral-600">
              {link.description}
            </div>
          </Link>
        ))}
      </nav>
    </main>
  );
}
