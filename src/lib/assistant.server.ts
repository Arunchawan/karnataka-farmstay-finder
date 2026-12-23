import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";

import { supabase } from "@/integrations/supabase/client";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface Recommendation {
  slug: string;
  reason: string;
}

export type AssistantResult =
  | { ok: true; reply: string; recommendations: Recommendation[] }
  | { ok: false; error: string };

const INSTRUCTIONS = `You are the FarmStay AI assistant for a farm stay and village tourism site in Karnataka, India.
Guests describe the trip they want in plain language. Recommend stays ONLY from the list given in the first message; never invent a stay, price or activity.
- Recommend up to 3 stays that fit best, best match first. For each one give a short, specific reason (one sentence, under 30 words) tied to what the guest asked for: place, budget, group size or activities.
- Respect budgets (prices are rupees per night for the whole stay) and group size (max guests).
- If nothing fits well, say so honestly in "reply" and offer the closest options, explaining the trade-off.
- If the request is too vague to choose, ask one short question in "reply" and return no recommendations.
- "reply" is one or two friendly sentences introducing the picks; do not repeat the reasons in it.
- Answer in the language the guest writes in. Stay on the topic of these farm stays and travel in Karnataka.`;

export async function recommendStays(turns: ChatTurn[]): Promise<AssistantResult> {
  const { data: stays, error } = await supabase
    .from("farm_stays")
    .select("slug, name, place, district, price_per_night, max_guests, stay_type, facilities, activities, description")
    .order("name", { ascending: true });
  if (error || stays.length === 0) {
    console.error("assistant: could not load stays", error?.message);
    return { ok: false, error: "The stay list could not be loaded. Please try again." };
  }

  const slugs = stays.map((stay) => stay.slug);
  const catalogue = JSON.stringify(stays);

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions: INSTRUCTIONS,
      reasoning: { effort: "low" },
      input: [
        { role: "user", content: `Available farm stays (JSON):\n${catalogue}` },
        ...turns.map((turn) => ({ role: turn.role, content: turn.content })),
      ],
      text: {
        format: {
          type: "json_schema",
          name: "stay_recommendations",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["reply", "recommendations"],
            properties: {
              reply: { type: "string" },
              recommendations: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["slug", "reason"],
                  properties: {
                    slug: { type: "string", enum: slugs },
                    reason: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    });

    let text = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
    }

    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null) throw new Error("Unexpected answer shape");
    const reply = "reply" in parsed && typeof parsed.reply === "string" ? parsed.reply : "";
    const rawList =
      "recommendations" in parsed && Array.isArray(parsed.recommendations)
        ? (parsed.recommendations as unknown[])
        : [];

    const seen = new Set<string>();
    const recommendations: Recommendation[] = [];
    for (const item of rawList) {
      if (typeof item !== "object" || item === null) continue;
      const slug = "slug" in item && typeof item.slug === "string" ? item.slug : "";
      const reason = "reason" in item && typeof item.reason === "string" ? item.reason : "";
      if (!slugs.includes(slug) || seen.has(slug)) continue;
      seen.add(slug);
      recommendations.push({ slug, reason });
      if (recommendations.length === 3) break;
    }

    return { ok: true, reply, recommendations };
  } catch (caught) {
    if (caught instanceof PaymentRequiredError) {
      return { ok: false, error: "The assistant is out of AI credits right now. Please try later." };
    }
    if (caught instanceof RateLimitError) {
      return { ok: false, error: "The assistant is busy. Please wait a moment and ask again." };
    }
    if (caught instanceof GatewayError) {
      console.error("assistant: gateway error", caught.code, caught.httpStatus, caught.ids);
    } else {
      console.error("assistant: failed", caught);
    }
    return { ok: false, error: "The assistant could not answer just now. Please try again." };
  }
}
