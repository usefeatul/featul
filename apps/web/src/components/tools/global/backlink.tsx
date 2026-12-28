"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"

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
        className="inline-flex h-10 items-center gap-1.5 rounded-full border-[1.5px] border-[#68BF97] bg-white pl-3.5 pr-4.5 text-sm font-semibold text-[#06301F] transition-colors hover:bg-[#ABE8CB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06301F]"
      >
        <ArrowLeft className="h-4 w-4" /> {text}
      </Link>
    </div>
  )
}