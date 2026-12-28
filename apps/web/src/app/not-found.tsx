import type { Metadata } from "next"
import Link from "next/link"
import { Illustration } from "@featul/ui/components/illustration";
import { Sand } from "@/components/landing/sand";
import { displayClass, focusRingClass } from "@/components/landing/shared";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
}

const buttonClass = `inline-flex h-11 w-full items-center justify-center rounded-[10px] border-[1.5px] px-5 text-[15px] font-semibold transition-[filter,border-color] sm:w-auto ${focusRingClass}`

export default function NotFound() {
  return (
    <div className="site-theme relative isolate flex min-h-screen flex-col bg-background text-foreground antialiased">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <Sand grain="light" />
      </div>
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <Illustration name="notFound" size={88} className="text-primary dark:text-primary" />
        <h1 className={`${displayClass} mt-6 text-3xl sm:text-4xl`}>Page not found</h1>
        <p className="mt-3 max-w-sm text-pretty text-base leading-7 text-muted-foreground">
          Check the address, or head back to where you were.
        </p>
        <div className="mt-7 flex w-full max-w-xs flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row">
          <Link
            href="/"
            className={`${buttonClass} border-[#2466BA] bg-[#2F7BD8] text-white [box-shadow:#FFFFFF40_0_1.5px_0_inset,#0000002E_0_2px_3px] hover:brightness-105`}
          >
            Go back home
          </Link>
          <Link href="/blog" className={`${buttonClass} border-[#D9D0B9] bg-card hover:border-primary`}>
            Read the blog
          </Link>
        </div>
      </main>
    </div>
  )
}
