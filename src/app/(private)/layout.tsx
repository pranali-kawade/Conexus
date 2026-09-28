import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import { auth } from "@/lib/auth";

export default async function PrivateLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar name={session.user.name} image={session.user.image ?? null} />
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
