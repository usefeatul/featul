export type RecentImage = { id: string; url: string; name: string; type: "image" }

/** How many pictures come back. */
const MAX_IMAGES = 24

const UPLOAD_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i

/** The file name someone uploaded, without the id storage puts in front of it. */
export function imageName(url: string): string {
  const last = new URL(url).pathname.split("/").pop() ?? ""
  let name = last
  try {
    name = decodeURIComponent(last)
  } catch {
    // A stray % in the address: show it as it is.
  }
  return name.replace(UPLOAD_ID, "") || "Image"
}

function isWebImage(src: unknown): src is string {
  if (typeof src !== "string") return false
  try {
    return new URL(src).protocol === "https:"
  } catch {
    return false
  }
}

/** Every picture in an editor document, in reading order. */
export function documentImages(node: unknown): string[] {
  if (!node || typeof node !== "object") return []
  const { type, attrs, content } = node as { type?: unknown; attrs?: { src?: unknown } | null; content?: unknown }
  const own = (type === "figure" || type === "image") && isWebImage(attrs?.src) ? [attrs.src] : []
  return Array.isArray(content) ? [...own, ...content.flatMap(documentImages)] : own
}

export type ImageDocument = { content: unknown; cover?: string | null; updatedAt: Date }

/** Pictures from the most recently edited documents first, each one once. */
export function recentImagesOf(documents: ImageDocument[]): RecentImage[] {
  const urls = new Set<string>()
  for (const { content, cover } of [...documents].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())) {
    for (const url of [cover, ...documentImages(content)]) {
      if (isWebImage(url)) urls.add(url)
    }
    if (urls.size >= MAX_IMAGES) break
  }
  return [...urls].slice(0, MAX_IMAGES).map((url) => ({ id: url, url, name: imageName(url), type: "image" }))
}
