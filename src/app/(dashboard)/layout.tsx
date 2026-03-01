import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import NavBar from "@/components/shared/NavBar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");
  if (!(session.user as any).isStaff) redirect("/unauthorized");
  return (
    <div className="min-h-screen bg-black font-mono">
      <NavBar />
      {children}
    </div>
  );
}