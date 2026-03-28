import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import LoginButton from "@/components/shared/LoginButton";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-8 font-mono">
      <div className="border border-zinc-700 p-8 w-96">
        <h2 className="text-emerald-400 font-bold tracking-widest mb-4">42 KRAKEN</h2>
        <hr className="border-zinc-700 mb-6" />
        <div className="flex flex-col gap-3 text-sm">
          <div className="flex gap-2">
            <span className="text-white font-bold w-20 shrink-0">SYSTEM:</span>
            <span className="text-zinc-400">42 Bangkok Piscine Tracker</span>
          </div>
          <div className="flex gap-2">
            <span className="text-white font-bold w-20 shrink-0">ACCESS:</span>
            <span className="text-zinc-400">STAFF & TUTORS ONLY</span>
          </div>
        </div>
      </div>
      <LoginButton />
    </div>
  );
}