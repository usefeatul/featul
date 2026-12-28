import { client } from "@featul/api/client"

/** Turns a short recording into text for the new post box. */
export async function transcribePostAudio(workspaceSlug: string, audio: string): Promise<string> {
  const res = await client.post.transcribe.$post({ workspaceSlug, audio, format: "wav" })
  if (!res.ok) {
    throw new Error("Failed to transcribe audio")
  }
  const data = await res.json()
  return data.text
}
