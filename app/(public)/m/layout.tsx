import type { ReactNode } from "react";

export default function PublicMenuLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background md:px-4 md:py-6">
      <div className="mx-auto min-h-dvh w-full max-w-md border-border bg-background md:min-h-[calc(100dvh-3rem)] md:overflow-hidden md:rounded-2xl md:border md:shadow-xl">
        {children}
      </div>
    </div>
  );
}
