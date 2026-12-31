"use client"

import Link from "next/link"
import { focusRingClass, yellowButtonClass } from "@/components/landing/shared"
import { APP_URL } from "@/config/auth"
import { Button } from "@featul/ui/components/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/tools/global/card"
import { cn } from "@featul/ui/lib/utils"

type ToolProductCtaProps = {
  title?: string
  description?: string
}

export default function ToolProductCta({
  title = "Run this inside Featul",
  description = "Collect votes on a feedback board, publish a public roadmap, and ship a changelog when the work is done.",
}: ToolProductCtaProps) {
  return (
    <Card>
      <CardHeader className="space-y-1 tracking-wide">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild variant="plain" className={cn(yellowButtonClass, focusRingClass, "h-12 rounded-[10px] px-6 text-base text-[#2A1D00] hover:bg-[#FFD86B] hover:text-[#2A1D00]")}>
          <Link href={APP_URL} data-sln-event="cta: tool signup clicked">
            Start for free
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}
