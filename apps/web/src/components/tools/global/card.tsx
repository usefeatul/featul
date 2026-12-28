import type { ComponentProps } from "react"
import { cardClass } from "@/components/landing/shared"
import { cn } from "@featul/ui/lib/utils"

export {
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@featul/ui/components/card"

/** The site's one card, with the same parts as the UI kit's card. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card" className={cn(cardClass, "flex flex-col gap-5 py-5 sm:py-6", className)} {...props} />
}
