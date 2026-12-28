import { SiteFooter } from "@/components/landing/footer";
import { LandingNav } from "@/components/landing/nav";
import { Sand } from "@/components/landing/sand";

export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="site-theme flex min-h-screen flex-col overflow-x-clip bg-background text-foreground antialiased">
      <LandingNav />
      <div className="relative isolate flex flex-1 flex-col">
        {/* The same gritty sand as the landing page, behind everything */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <Sand grain="light" />
        </div>
        {children}
      </div>
      <SiteFooter />
    </div>
  );
}
