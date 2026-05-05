import { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { MobileNav } from "./MobileNav";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-gray-50 pb-16 md:pb-0">
      <Navbar />
      <main className="flex-1 flex flex-col w-full">
        {children}
      </main>
      <MobileNav />
    </div>
  );
}
