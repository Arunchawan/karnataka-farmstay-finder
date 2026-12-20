import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { recommendStays } from "./assistant.server";

const inputSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(24),
});

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }) => recommendStays(data.messages));
