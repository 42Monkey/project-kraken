import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import LoginButton from "@/components/shared/LoginButton";
import BinaryRain from "@/components/shared/BinaryRain";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/dashboard");

  return (
    <div className="relative min-h-screen bg-black overflow-hidden">
      {/* Matrix Binary Rain Background */}
      <BinaryRain />
      
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/50" />
      
      {/* Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        {/* Login Card */}
        <div className="relative group">
          {/* Glow Effect */}
          <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500 to-emerald-800 rounded-lg blur opacity-20 group-hover:opacity-30 transition duration-500" />
          
          {/* Card Content */}
          <div className="relative bg-black/80 backdrop-blur-sm border border-emerald-500/20 rounded-lg p-8 w-[380px] shadow-2xl animate-drift-in">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="inline-block relative">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent font-mono tracking-wider">
                  42 KRAKEN
                </h1>
                <div className="absolute -bottom-2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />
              </div>
              <p className="text-emerald-400/50 text-xs font-mono mt-4 tracking-wider">
                42 Bangkok Tracker
              </p>
            </div>
            
            {/* Login Button */}
            <LoginButton />
            
            {/* Footer */}
            <div className="mt-6 text-center">
              <p className="text-emerald-500/30 text-[10px] font-mono tracking-wider">
                RESTRICTED ACCESS
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}