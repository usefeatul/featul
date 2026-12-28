import React from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar"

/** Two soft colours picked by `seed`, so a person without a photo always looks the same. */
function gradientFor(seed: string) {
  const first = parseInt(seed.slice(0, 4), 16) % 360 || 0
  // Neighbouring hues, so the blend stays clean instead of turning muddy.
  const second = (first + 45 + (parseInt(seed.slice(4, 8), 16) % 65 || 0)) % 360
  return `linear-gradient(165deg, hsl(${first} 62% 42%) 10%, hsl(${second} 82% 66%))`
}

/** A person's photo, or their gradient when they have none. */
export function PersonAvatar({
  name,
  image,
  seed,
  className,
}: {
  name: string
  image?: string | null
  seed: string
  className?: string
}) {
  return (
    <Avatar className={className}>
      {image ? <AvatarImage src={image} alt={name} /> : null}
      <AvatarFallback role="img" aria-label={name} style={{ backgroundImage: gradientFor(seed) }} />
    </Avatar>
  )
}
