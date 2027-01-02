import type { Metadata } from 'next'
import { SITE_URL, DEFAULT_OG_IMAGE, DEFAULT_TITLE } from '@/config/seo'
import { getWorkspaceBySlug, getBoardByWorkspaceSlug } from '@/lib/workspace'
import { db, board, post } from "@featul/db"
import { eq, and } from "drizzle-orm"

function normalizePath(path?: string) {
  if (!path) return '/'
  return path.startsWith('/') ? path : `/${path}`
}

export function pageUrl(path?: string) {
  const p = normalizePath(path)
  return `${SITE_URL}${p}`
}

type BaseMetaArgs = {
  title: string
  description: string
  path?: string
  image?: string
  absoluteTitle?: boolean
  indexable?: boolean
  baseUrl?: string
  includeBrand?: boolean
}

/** Builds Next.js Metadata with OG/Twitter and optional noindex. */
export function createPageMetadata({ title, description, path, image, absoluteTitle, indexable, baseUrl, includeBrand }: BaseMetaArgs): Metadata {
  const img = image || DEFAULT_OG_IMAGE
  const canonical = normalizePath(path || '/')
  const brand = DEFAULT_TITLE || 'featul'
  const hasBrand = typeof title === 'string' && title.includes(brand)
  const withBrand = includeBrand ?? true
  const finalTitle = withBrand ? (hasBrand ? title : `${title} - ${brand}`) : title
  const base = baseUrl || SITE_URL
  const fullUrl = `${base}${canonical}`
  const useAbsolute = absoluteTitle !== false
  const titleProp: Metadata['title'] = useAbsolute ? { absolute: finalTitle } : finalTitle
  return {
    title: titleProp,
    description,
    alternates: { canonical: baseUrl ? fullUrl : canonical },
    ...(indexable === false
      ? { robots: { index: false, follow: false } }
      : indexable === true
        ? { robots: { index: true, follow: true } }
        : {}),
    openGraph: {
      url: fullUrl,
      type: 'website',
      title: finalTitle,
      description,
      images: [{ url: img, width: 1200, height: 630, alt: finalTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: finalTitle,
      description,
      images: [img],
    },
  }
}


/** Workspace homepage metadata; uses custom domain when set. */
export async function createWorkspaceMetadata(slug: string): Promise<Metadata> {
  const ws = await getWorkspaceBySlug(slug)
  const title = ws?.name || 'Workspace'
  const baseUrl = ws?.customDomain ? `https://${ws.customDomain}` : `https://${slug}.featul.com`
  const meta = createPageMetadata({
    title,
    description: ws?.domain ? `Feedback for ${ws.domain}` : title,
    path: '/',
    image: ws?.logo || undefined,
    absoluteTitle: true,
    baseUrl,
    includeBrand: false,
    indexable: true,
  })
  return {
    ...meta,
    ...(ws?.logo ? { icons: { icon: [ws.logo], shortcut: [ws.logo], apple: [ws.logo] } } : {}),
  }
}

/** Post page metadata; strips HTML for the description. */
export async function createPostMetadata(subdomain: string, postSlug: string, pathPrefix: string = '/p'): Promise<Metadata> {
  const ws = await getWorkspaceBySlug(subdomain)
  if (!ws) return {}

  const [p] = await db
    .select({ title: post.title, content: post.content, image: post.image })
    .from(post)
    .innerJoin(board, eq(post.boardId, board.id))
    .where(
      and(
        eq(board.workspaceId, ws.id),
        eq(board.isPublic, true),
        eq(board.isSystem, false),
        eq(post.status, 'published'),
        eq(post.isPrivate, false),
        eq(post.slug, postSlug),
      ),
    )
    .limit(1)

  if (!p) return {}

  const title = `${p.title} - ${ws.name || subdomain}`
  // Simple strip tags
  const plainText = p.content ? p.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : ''
  const description = plainText.slice(0, 160) || title
  const baseUrl = ws.customDomain ? `https://${ws.customDomain}` : `https://${subdomain}.featul.com`
  const path = `${pathPrefix}/${postSlug}`

  const meta = createPageMetadata({
    title,
    description,
    path,
    image: p.image || ws.logo || undefined,
    absoluteTitle: true,
    baseUrl,
    includeBrand: false,
    indexable: true,
  })

  return {
    ...meta,
    ...(ws.logo ? { icons: { icon: [ws.logo], shortcut: [ws.logo], apple: [ws.logo] } } : {}),
  }
}

/** Section metadata; changelog also advertises the RSS feed. */
export async function createWorkspaceSectionMetadata(slug: string, section: 'feedback' | 'roadmap' | 'changelog', opts?: { boardSlug?: string }): Promise<Metadata> {
  const ws = await getWorkspaceBySlug(slug)
  const name = ws?.name || slug
  const baseUrl = ws?.customDomain ? `https://${ws.customDomain}` : `https://${slug}.featul.com`
  const path = section === 'feedback'
    ? (opts?.boardSlug ? `/board/${opts.boardSlug}` : '/')
    : section === 'roadmap'
    ? '/roadmap'
    : '/changelog'
  let label = section === 'feedback' ? 'All Feedback' : section === 'roadmap' ? 'Roadmap' : 'Changelog'
  if (section === 'feedback' && opts?.boardSlug) {
    const b = await getBoardByWorkspaceSlug(slug, opts.boardSlug)
    if (b?.name) label = b.name
  }
  const title = `${label} - ${name}`
  const description = title
  const meta = createPageMetadata({
    title,
    description,
    path,
    image: ws?.logo || undefined,
    absoluteTitle: true,
    baseUrl,
    includeBrand: false,
    indexable: true,
  })
  const types =
    section === "changelog"
      ? {
          "application/rss+xml": `${baseUrl}/changelog/feed.xml`,
        }
      : undefined
  return {
    ...meta,
    ...(types
      ? {
          alternates: {
            ...(meta.alternates || {}),
            types,
          },
        }
      : {}),
    ...(ws?.logo ? { icons: { icon: [ws.logo], shortcut: [ws.logo], apple: [ws.logo] } } : {}),
  }
}

/** Public help center page on the workspace's own domain; `label` is the collection or article title. */
export async function createHelpMetadata(
  slug: string,
  opts: {
    path: string;
    label?: string;
    description?: string | null;
    /** The same page in other languages: language code to path. */
    languages?: Record<string, string>;
    /** False for pages search engines shouldn't list, like search results. */
    indexable?: boolean;
  },
): Promise<Metadata> {
  const ws = await getWorkspaceBySlug(slug)
  const name = ws?.name || slug
  const baseUrl = ws?.customDomain ? `https://${ws.customDomain}` : `https://${slug}.featul.com`
  const title = opts.label ? `${opts.label} - ${name} Help Center` : `Help Center - ${name}`
  const meta = createPageMetadata({
    title,
    description: opts.description || `Guides and answers from the ${name} team.`,
    path: opts.path,
    image: ws?.logo || undefined,
    absoluteTitle: true,
    baseUrl,
    includeBrand: false,
    indexable: opts.indexable ?? true,
  })
  if (!opts.languages) return meta
  const languages = Object.fromEntries(
    Object.entries(opts.languages).map(([code, path]) => [code, `${baseUrl}${path}`]),
  )
  return { ...meta, alternates: { ...meta.alternates, languages } }
}
