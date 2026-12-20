import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, MapPin, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import logo from "@/assets/farmstay-logo.png";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import { askAssistant } from "@/lib/assistant.functions";
import { formatRupees } from "@/lib/format";
import { stayImage } from "@/lib/stay-images";
import { staysQueryOptions, type Stay } from "@/lib/stays";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  recommendations: { slug: string; reason: string }[];
  failed: boolean;
}

const SUGGESTIONS = [
  "A quiet coffee estate for 4 under ₹3,500 a night",
  "Village life with kids: bullock cart rides and farm cooking",
  "Somewhere near water with a campfire for a weekend",
];

export const Route = createFileRoute("/assistant")({
  loader: ({ context }) => context.queryClient.ensureQueryData(staysQueryOptions),
  head: () => ({
    meta: [
      { title: "AI assistant — FarmStay AI" },
      {
        name: "description",
        content:
          "Describe the farm stay you want in plain words and get matching stays in Karnataka with a reason for each.",
      },
      { property: "og:title", content: "AI assistant — FarmStay AI" },
      {
        property: "og:description",
        content: "Tell the assistant what trip you want. It picks farm stays that fit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantPage,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">The assistant could not be loaded</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : "Please refresh the page."}
      </p>
    </div>
  ),
  notFoundComponent: () => <div className="p-10 text-center">Page not found</div>,
});

function AssistantPage() {
  const { data: stays } = useSuspenseQuery(staysQueryOptions);
  const ask = useServerFn(askAssistant);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const nextId = useRef(1);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const staysBySlug = new Map<string, Stay>(stays.map((stay) => [stay.slug, stay]));

  const mutation = useMutation({
    mutationFn: (history: ChatMessage[]) =>
      ask({
        data: {
          messages: history
            .filter((message) => !message.failed)
            .slice(-20)
            .map((message) => ({
              role: message.role,
              content:
                message.recommendations.length > 0
                  ? `${message.text}\nRecommended: ${message.recommendations.map((item) => item.slug).join(", ")}`
                  : message.text || "(no text)",
            })),
        },
      }),
    onSuccess: (result) => {
      const id = nextId.current++;
      setMessages((current) => [
        ...current,
        result.ok
          ? {
              id,
              role: "assistant",
              text: result.reply,
              recommendations: result.recommendations,
              failed: false,
            }
          : { id, role: "assistant", text: result.error, recommendations: [], failed: true },
      ]);
    },
    onError: () => {
      const id = nextId.current++;
      setMessages((current) => [
        ...current,
        {
          id,
          role: "assistant",
          text: "The assistant could not answer just now. Please try again.",
          recommendations: [],
          failed: true,
        },
      ]);
    },
  });

  const pending = mutation.isPending;
  useEffect(() => {
    if (!pending) textareaRef.current?.focus();
  }, [pending, messages.length]);

  function send(text: string) {
    const trimmed = text.trim().slice(0, 1000);
    if (trimmed === "" || pending) return;
    const userMessage: ChatMessage = {
      id: nextId.current++,
      role: "user",
      text: trimmed,
      recommendations: [],
      failed: false,
    };
    const history = [...messages, userMessage];
    setMessages(history);
    mutation.mutate(history);
  }

  return (
    <main className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-3xl flex-col px-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <img src={logo} alt="" width={40} height={40} className="size-10 shrink-0 rounded-xl" />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold">FarmStay assistant</h1>
            <p className="truncate text-sm text-muted-foreground">
              Describe your trip. I pick from our {stays.length} farm stays.
            </p>
          </div>
        </div>
        {messages.length > 0 ? (
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => {
              setMessages([]);
              textareaRef.current?.focus();
            }}
          >
            <RotateCcw className="size-4" />
            <span className="hidden sm:inline">Start over</span>
          </Button>
        ) : null}
      </div>

      <Conversation className="min-h-0 flex-1 rounded-2xl border border-border bg-card">
        <ConversationContent className="gap-6 p-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <img src={logo} alt="" width={64} height={64} className="size-16 rounded-2xl" />
              <div>
                <h2 className="text-lg font-semibold">What kind of farm stay do you want?</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tell me the place, budget, group or activities, in your own words.
                </p>
              </div>
              <div className="flex w-full max-w-md flex-col gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="rounded-xl border border-border bg-background px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <Message key={message.id} from={message.role}>
                <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
                  {message.role === "assistant" ? (
                    message.failed ? (
                      <p className="text-destructive">{message.text}</p>
                    ) : (
                      <MessageResponse>{message.text}</MessageResponse>
                    )
                  ) : (
                    <p className="whitespace-pre-wrap">{message.text}</p>
                  )}
                </MessageContent>
                {message.recommendations.length > 0 ? (
                  <ul className="flex w-full flex-col gap-3">
                    {message.recommendations.map((item) => {
                      const stay = staysBySlug.get(item.slug);
                      if (!stay) return null;
                      return (
                        <li key={item.slug}>
                          <Link
                            to="/stays/$slug"
                            params={{ slug: stay.slug }}
                            className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 rounded-xl border border-border bg-background p-2.5 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:grid-cols-[7rem_minmax(0,1fr)]"
                          >
                            <img
                              src={stayImage(stay.slug)}
                              alt=""
                              loading="lazy"
                              className="aspect-square w-full rounded-lg object-cover"
                            />
                            <div className="min-w-0 text-sm">
                              <p className="truncate font-display text-base font-semibold">
                                {stay.name}
                              </p>
                              <p className="flex items-center gap-1 text-muted-foreground">
                                <MapPin className="size-3.5 shrink-0" />
                                <span className="truncate">
                                  {stay.place}, {stay.district} ·{" "}
                                  {formatRupees(stay.price_per_night)} / night
                                </span>
                              </p>
                              <p className="mt-1.5 text-foreground">{item.reason}</p>
                              <p className="mt-1.5 flex items-center gap-1 font-semibold text-primary">
                                View stay <ArrowRight className="size-3.5" />
                              </p>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </Message>
            ))
          )}
          {pending ? (
            <Message from="assistant">
              <MessageContent>
                <Shimmer>Looking through the farm stays…</Shimmer>
              </MessageContent>
            </Message>
          ) : null}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="py-4">
        <PromptInput onSubmit={(message) => send(message.text)}>
          <PromptInputTextarea
            ref={textareaRef}
            autoFocus
            maxLength={1000}
            placeholder="e.g. A peaceful stay near a river for two, under ₹4,000"
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={pending ? "submitted" : "ready"} disabled={pending} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </main>
  );
}
