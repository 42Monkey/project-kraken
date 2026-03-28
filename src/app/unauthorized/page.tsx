import ReturnButton from "@/components/shared/ReturnButton";export const metadata = { title: "401 Unauthorized" };

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-8 font-mono">
      <div className="border border-zinc-700 p-8 w-96">
        <h2 className="text-red-500 font-bold tracking-widest mb-4">401 UNAUTHORIZED</h2>
        <hr className="border-zinc-700 mb-6" />
        <div className="flex flex-col gap-3 text-sm">
          <div className="flex gap-2">
            <span className="text-white font-bold w-24 shrink-0">STATUS:</span>
            <span className="text-zinc-400">Access denied</span>
          </div>
          <div className="flex gap-2">
            <span className="text-white font-bold w-24 shrink-0">REASON:</span>
            <span className="text-zinc-400">You are not staff or a tutor.</span>
          </div>
          <div className="flex gap-2">
            <span className="text-white font-bold w-24 shrink-0">PRIZE:</span>
            <span className="text-zinc-400">You have been TIGGED.</span>
          </div>
        </div>
      </div>
      <ReturnButton />
    </div>
  );
}