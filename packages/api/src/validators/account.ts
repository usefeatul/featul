import { z } from "zod";

export const deleteAccountInputSchema = z.object({
  confirmation: z.literal("DELETE"),
});

export const revokeSessionInputSchema = z.object({
  sessionId: z.string().min(1),
});

export const switchDeviceAccountInputSchema = z.object({
  userId: z.string().min(1),
});

export const removeDeviceAccountInputSchema = z.object({
  userId: z.string().min(1),
});

/** A person's Appearance settings, saved to their account. */
export const savePreferencesInputSchema = z.object({
  prefs: z
    .object({
      theme: z.enum(["system", "light", "dark"]),
      openIn: z.enum(["peek", "page"]),
      textSize: z.enum(["small", "default", "large"]),
      rows: z.enum(["compact", "comfortable"]),
      dates: z.enum(["relative", "exact"]),
      startPage: z.enum(["requests", "roadmap", "changelog", "help"]),
      reduceMotion: z.boolean(),
    })
    .partial(),
});
