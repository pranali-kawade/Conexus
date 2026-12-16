"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import Brand from "@/components/layout/Brand";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/auth-client";

export default function Navbar({ name, image }: { name: string; image: string | null }) {
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 conexus-app-nav border-b px-4 sm:px-7">
      <div className="flex min-w-0 items-center gap-2 sm:gap-5">
        <div className="shrink-0"><Brand /></div>
        <Link href="/dashboard" className="shrink-0 whitespace-nowrap border-l pl-2 text-sm font-medium text-muted-foreground hover:text-primary sm:pl-5">
          My Projects
        </Link>
        <div className="flex min-w-0 items-center gap-2 has-[#project-header-title:empty]:hidden sm:gap-5">
          <span aria-hidden="true" className="shrink-0 text-sm text-muted-foreground">{">"}</span>
          <div id="project-header-title" className="min-w-0" />
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger className="shrink-0 rounded-full border border-[#a6bfb2] focus-visible:ring-2" aria-label="Account menu">
          <Avatar>
            {image && <AvatarImage src={image} alt={name} referrerPolicy="no-referrer" className="object-cover" />}
            <AvatarFallback className="bg-[#e2ecd6] text-primary">{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleSignOut}>
            <LogOut />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
