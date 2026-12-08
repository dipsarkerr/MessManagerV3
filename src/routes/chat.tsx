import { createFileRoute } from "@tanstack/react-router";
import { Send, Smile } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { MemberAvatar, PageHeader, Panel } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDay, formatTime, newId } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/chat")({
  head: () => pageHead("Group Chat", "Chat with everyone in your mess."),
  component: ChatPage,
});

const EMOJIS = ["😀", "😂", "😅", "😍", "🙏", "👍", "👏", "🔥", "🎉", "❤️", "😋", "🍛", "🍗", "🐟", "🥚", "☕", "🛒", "💸", "😴", "🤝"];

function ChatPage() {
  const { data, mess, currentUser, add, t, memberName } = useApp();
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const messages = [...data.messages].sort((a, b) => a.time.localeCompare(b.time));

  // Keep the newest message in view.
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const message = text.trim();
    if (!message) return;
    add("messages", { id: newId("msg"), memberId: currentUser.id, text: message, time: new Date().toISOString() });
    setText("");
  };

  return (
    <>
      <PageHeader title={t("chat")} description={`${mess.name} · ${data.members.length} members`} />
      <Panel className="flex h-[calc(100dvh-15rem)] min-h-96 flex-col md:h-[calc(100dvh-12rem)]">
        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-label="Messages">
          {messages.map((m, index) => {
            const mine = m.memberId === currentUser.id;
            const previous = messages[index - 1];
            const newDay = !previous || previous.time.slice(0, 10) !== m.time.slice(0, 10);
            return (
              <div key={m.id}>
                {newDay ? (
                  <p className="my-3 text-center text-xs text-muted-foreground">{formatDay(m.time.slice(0, 10))}</p>
                ) : null}
                <div className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
                  {mine ? null : <MemberAvatar name={memberName(m.memberId)} size="sm" />}
                  <div className={cn("max-w-[80%] sm:max-w-[65%]", mine && "text-right")}>
                    {mine ? null : <p className="mb-0.5 text-xs text-muted-foreground">{memberName(m.memberId)}</p>}
                    <p
                      className={cn(
                        "inline-block rounded-lg px-3 py-2 text-left text-sm break-words whitespace-pre-wrap",
                        mine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                      )}
                    >
                      {m.text}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{formatTime(m.time)}</p>
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottom} />
        </div>

        <form onSubmit={send} className="flex items-center gap-2 border-t p-3">
          <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Add emoji">
                <Smile />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-2">
              <div className="grid grid-cols-5 gap-1">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="cursor-pointer rounded p-1.5 text-xl hover:bg-accent"
                    onClick={() => {
                      setText((current) => current + emoji);
                      setEmojiOpen(false);
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <Input
            aria-label="Message"
            placeholder="Write a message"
            className="bg-card"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" disabled={!text.trim()}>
            <Send /> <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
      </Panel>
    </>
  );
}
