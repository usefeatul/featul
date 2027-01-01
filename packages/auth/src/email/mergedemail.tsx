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

export interface UnmergedEmailProps {
  recipientName?: string
  workspaceName: string
  /** The request that is open again. */
  sourceTitle: string
  /** The request it had been merged into. */
  targetTitle: string
  sourceUrl: string
  brand?: Brand
}

export function UnmergedEmail({ recipientName, workspaceName, sourceTitle, targetTitle, sourceUrl, brand }: UnmergedEmailProps) {
  return (
    <BrandedEmail
      title={`${sourceTitle} is back on its own`}
      intro={`Hi ${recipientName || "there"},`}
      body={`The ${workspaceName} team undid a merge. The request you follow is open again with your vote on it, so you will hear when it moves.`}
      details={[
        { label: "Open again", value: sourceTitle },
        { label: "No longer in", value: targetTitle },
      ]}
      ctaText="View request"
      ctaUrl={sourceUrl}
      brand={brand}
    />
  )
}

export async function renderUnmergedEmail(props: UnmergedEmailProps) {
  const element = <UnmergedEmail {...props} />
  const html = await render(element)
  const text = toPlainText(html)
  return { html, text }
}
