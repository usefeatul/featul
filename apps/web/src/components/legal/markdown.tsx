import React from "react"
import ReactMarkdown from "react-markdown"
import Image from "next/image"
import type { TocItem } from "@/lib/toc"

type Props = {
  markdown: string
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
}

function textOf(children: React.ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children)
  if (Array.isArray(children)) return children.map(textOf).join("")
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return textOf(children.props.children)
  }
  return ""
}

/** The `##` headings, for the "On this page" outline. Ids match the ones rendered below. */
export function extractLegalToc(markdown: string): TocItem[] {
  return markdown
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .map((line) => {
      const text = line.replace(/^##\s+/, "").replace(/\*\*/g, "").trim()
      return { id: slugify(text), text, level: 2 as const }
    })
}

export default function LegalMarkdown({ markdown }: Props) {

  return (
    <ReactMarkdown

      components={{
        h2: ({ children }) => (
          <h2 id={slugify(textOf(children))} className="scroll-mt-28">
            {children}
          </h2>
        ),
        a: ({ href, children }) => {
          const url = typeof href === "string" ? href : ""
          const isExternal = /^https?:\/\//.test(url)
          return (
            <a
              href={url}
              className="text-primary"
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer nofollow" : undefined}
            >
              {children}
            </a>
          )
        },
        img: ({ src, alt }) => {
          const url = typeof src === "string" ? src : ""
          return (
            <Image
              src={url}
              alt={(typeof alt === "string" ? alt : undefined) ?? ""}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
          )
        },
      }}
    >
      {markdown}
    </ReactMarkdown>
  )
}
