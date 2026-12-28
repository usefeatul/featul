import type { ComponentType } from "react"
import {
  IconBoltFilled,
  IconBookFilled,
  IconBrandGithubFilled,
  IconCodeCircleFilled,
  IconKeyboardFilled,
  IconPaletteFilled,
} from "@tabler/icons-react"
import type { DocsTopicIconKey } from "@/config/docsNav"
import { cardClass } from "@/components/landing/shared"

/** The site's card, as a column: the frame for every docs surface. */
export const docsSectionClass = `${cardClass} flex min-w-0 flex-col`

const ICONS: Record<DocsTopicIconKey, ComponentType<{ className?: string; size?: number }>> = {
  book: IconBookFilled,
  bolt: IconBoltFilled,
  palette: IconPaletteFilled,
  code: IconCodeCircleFilled,
  keyboard: IconKeyboardFilled,
  github: IconBrandGithubFilled,
}

export function DocsTopicIcon({
  icon,
  className,
}: {
  icon?: DocsTopicIconKey
  className?: string
}) {
  const Icon = ICONS[icon ?? "book"] ?? IconBookFilled
  return <Icon aria-hidden size={18} className={className} />
}
