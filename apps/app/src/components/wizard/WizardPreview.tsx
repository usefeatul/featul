"use client"

import Image from "next/image"
import { FolderTab } from "@/components/auth/brand/folder-tab"
import { Sand } from "@/components/auth/brand/sand"
import { WIZARD_PREVIEW_IMAGE } from "./steps"

/** The dashboard beside the auth forms, in the website's blue folder. */
export default function WizardPreview() {
  return (
    <div className="hidden min-h-0 flex-col lg:flex lg:h-full">
      <div aria-hidden className="relative z-10 -mb-1 ml-7 flex shrink-0 text-white">
        <FolderTab color="blue" className="relative pb-1">
          <span className="relative text-base font-semibold">Feedback boards</span>
        </FolderTab>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[28px] border-[1.5px] border-[#79B3F7] bg-[#2F7BD8] [box-shadow:#FFFFFF38_0_0_0_1.5px_inset]">
        <Sand grain="mid" dunes="panel" tone="#569EEC" />
        <div className="absolute right-0 bottom-0 left-[12%] top-[8%] overflow-hidden rounded-tl-[18px] border-t-[5px] border-l-[5px] border-white/40 [box-shadow:#05193C66_0_30px_70px]">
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
  )
}
