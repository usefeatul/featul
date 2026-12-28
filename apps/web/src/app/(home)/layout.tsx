import { LandingNav } from "@/components/landing/nav";

/** The landing page composes its own footer; every other page uses `(site)`. */
export default function HomeLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-[#0B1E40] font-[family-name:var(--font-inter)] antialiased">
      <LandingNav />
      {children}
    </div>
  );
}
