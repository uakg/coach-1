import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Plus, Sparkles, MessageCircle } from "lucide-react";

interface Message {
  id: string;
  role: string;
  content: string;
  created_at: string;
}

interface Conversation {
  id: string;
  title: string | null;
  created_at: string;
}

export default function Coach() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("coach_conversations")
      .select("id, title, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) {
          setConversations(data);
          if (data.length > 0 && !activeConv) setActiveConv(data[0].id);
        }
      });
  }, [user]);

  useEffect(() => {
    if (!activeConv) return;
    supabase
      .from("coach_messages")
      .select("*")
      .eq("conversation_id", activeConv)
      .order("created_at")
      .then(({ data }) => {
        if (data) setMessages(data as Message[]);
      });
  }, [activeConv]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const newConversation = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("coach_conversations")
      .insert({ user_id: user.id, title: "Neue Unterhaltung" })
      .select("id, title, created_at")
      .single();
    if (data) {
      setConversations([data, ...conversations]);
      setActiveConv(data.id);
      setMessages([]);
    }
  };

  const sendMessage = async () => {
    if (!user || !input.trim() || !activeConv) return;
    setSending(true);

    const { data: msg } = await supabase
      .from("coach_messages")
      .insert({ conversation_id: activeConv, user_id: user.id, role: "user", content: input.trim() })
      .select("*")
      .single();

    if (msg) setMessages((prev) => [...prev, msg as Message]);
    setInput("");

    const { data: reply } = await supabase
      .from("coach_messages")
      .insert({
        conversation_id: activeConv,
        user_id: user.id,
        role: "assistant",
        content: "KI-Antwort wird später integriert. Die API-Anbindung an Claude erfolgt nach dem Export.",
      })
      .select("*")
      .single();

    if (reply) setMessages((prev) => [...prev, reply as Message]);
    setSending(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] md:h-[calc(100vh-5rem)] max-w-3xl">
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-2xl font-display font-bold tracking-tight">KI-Coach</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Dein persönlicher Trainingsberater</p>
      </div>

      {/* Conversation selector */}
      <div className="flex items-center gap-2 mb-4">
        <Select value={activeConv || ""} onValueChange={setActiveConv}>
          <SelectTrigger className="flex-1">
            <SelectValue placeholder="Unterhaltung wählen" />
          </SelectTrigger>
          <SelectContent>
            {conversations.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.title || "Unterhaltung"}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="secondary" size="icon" onClick={newConversation}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-4 scrollbar-thin">
        {!activeConv ? (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <MessageCircle className="h-8 w-8 text-primary" />
            </div>
            <p className="text-muted-foreground text-sm text-center">
              Erstelle eine neue Unterhaltung,<br />um loszulegen.
            </p>
            <Button variant="secondary" size="sm" onClick={newConversation}>
              <Plus className="mr-2 h-4 w-4" /> Neue Unterhaltung
            </Button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <MessageCircle className="h-6 w-6 text-primary" />
            </div>
            <p className="text-muted-foreground text-sm">Stelle deine erste Frage.</p>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-md"
                    : "bg-card border border-border rounded-bl-md"
                }`}
              >
                {m.role === "assistant" && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                    <Sparkles className="h-3 w-3" /> Coach
                  </div>
                )}
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      {activeConv && (
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nachricht eingeben..."
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
            disabled={sending}
            className="rounded-full"
          />
          <Button onClick={sendMessage} disabled={sending || !input.trim()} size="icon" className="rounded-full shrink-0">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
