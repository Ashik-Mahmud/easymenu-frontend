import type { ReactNode } from "react";
import Link from "next/link";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <header className="absolute inset-x-4 top-4 flex items-center justify-between sm:inset-x-8">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-sm text-primary-foreground">EM</span>
          <span>EasyMenu</span>
        </Link>
        <div className="flex items-center gap-1">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>
      {children}
    </main>
  );
}
