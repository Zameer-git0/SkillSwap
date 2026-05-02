import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <h1 className="text-5xl font-extrabold text-slate-900 tracking-tight sm:text-6xl mb-6">
        Swap Skills, Not Money
      </h1>
      <p className="mt-4 text-xl text-slate-600 max-w-2xl mx-auto mb-10">
        Join SkillSwap to teach what you know and learn what you want. Connect with peers for a mutual exchange of knowledge.
      </p>
      <div className="flex gap-4">
        <Link href="/login" className="bg-primary text-white rounded-2xl px-8 py-4 text-lg font-semibold hover:bg-blue-600 transition-colors shadow-soft">
          Get Started
        </Link>
        <Link href="/discover" className="bg-white text-slate-900 rounded-2xl px-8 py-4 text-lg font-semibold hover:bg-slate-50 transition-colors border border-slate-200">
          Explore
        </Link>
      </div>
    </div>
  );
}
