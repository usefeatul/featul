import React from "react"
import { render, toPlainText } from "@react-email/render"
import { BrandedEmail, Brand } from "./brandemail"

export interface MergedEmailProps {
  recipientName?: string
  workspaceName: string
  /** The request the person voted on, now closed. */
  sourceTitle: string
  /** The request that carries it from now on. */
  targetTitle: string
  targetUrl: string
  brand?: Brand
}

export function MergedEmail({
  recipientName,
  workspaceName,
  sourceTitle,
  targetTitle,
  targetUrl,
  brand,
}: MergedEmailProps) {
  return (
    <BrandedEmail
      title={`Your idea is now tracked in ${targetTitle}`}
      intro={`Hi ${recipientName || "there"},`}
      body={`The ${workspaceName} team merged a request you follow into one that asks for the same thing. Your vote came with it, so you will hear when it moves.`}
      details={[
        { label: "Closed", value: sourceTitle },
        { label: "Now in", value: targetTitle },
      ]}
      ctaText="View request"
      ctaUrl={targetUrl}
      brand={brand}
    />
  )
}

export async function renderMergedEmail(props: MergedEmailProps) {
  const element = <MergedEmail {...props} />
  const html = await render(element)
  const text = toPlainText(html)
  return { html, text }
}
