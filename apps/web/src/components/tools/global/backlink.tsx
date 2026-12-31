"use client"

import Link from "next/link"
import { useParams } from "next/navigation"

type BackLinkProps = {
  text?: string
  className?: string
}

export default function BackLink({ text = "View our other tools", className = "mt-2" }: BackLinkProps) {
  const params = useParams() as { category?: string | string[] }
  const category = Array.isArray(params.category) ? params.category?.[0] : params.category
  const href = category ? `/tools/categories/${category}` : "/tools/categories"

  return (
    <div className={className} data-component="BackLink">
      <Link
        href={href}
        aria-label="Back to our tools categories"
        className="group inline-flex min-h-10 items-center gap-1.5 rounded-sm text-[17px] font-semibold text-[#0B1E40] underline decoration-[1.5px] underline-offset-[5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1E40]"
      >
        <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:-translate-x-0.5 motion-reduce:transform-none">
          <path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {text}
      </Link>
    </div>
  )
}