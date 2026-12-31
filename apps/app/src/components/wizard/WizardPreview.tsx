"use client"

import Image from "next/image"
import { PageStack } from "@/components/brand/print"
import { Sand } from "@/components/brand/sand"
import { SquareTab } from "@/components/brand/square-tab"
import { TONES } from "@/components/brand/tones"
import { WIZARD_PREVIEW_IMAGE } from "./steps"

/** The dashboard beside the auth forms, in the website's square blue panel with pages under it. */
export default function WizardPreview() {
  return (
    <div className="hidden min-h-0 flex-col pt-13 lg:flex lg:h-full">
      <div className="relative flex min-h-0 flex-1 flex-col border-[1.5px] border-[#79B3F7] bg-[#2F7BD8] [box-shadow:#FFFFFF38_0_1.5px_0_inset]">
        <div aria-hidden className="absolute top-[-50.5px] left-7 z-10">
          <SquareTab tone={TONES.blue}>Feedback boards</SquareTab>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <Sand grain="mid" dunes="panel" tone="#569EEC" />
          <div className="absolute right-0 bottom-0 left-[12%] top-[8%] overflow-hidden rounded-tl-xl border-t-[1.5px] border-l-[1.5px] border-white [box-shadow:#05193C66_0_30px_70px]">
            <Image
              src={WIZARD_PREVIEW_IMAGE}
              alt="Featul dashboard"
              fill
              quality={100}
              sizes="max(100vh, 45vw)"
              className="object-cover object-left-top"
            />
          </div>
        </div>
      </div>
      <PageStack />
    </div>
  )
}
