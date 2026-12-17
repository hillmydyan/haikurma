"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  ChevronRight,
  Database,
  LayoutGrid,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  type AiSkillItem,
  type ConnectionsState,
  IntegrationsModal,
  KURMABOT_SKILLS,
} from "@/components/IntegrationsModal";
import { MarkdownMessage } from "@/components/MarkdownMessage";

interface ChatSessionItem {
  id: string;
  title: string;
  updatedAt: string;
}

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCallsJson?: string | null;
  createdAt: string;
}

const SKILLS_STORAGE_KEY = "kurmabot_installed_skills";

export function ChatClient({
  initialOpenIntegrations = false,
  initialSuccess = "",
  initialError = "",
}: {
  initialOpenIntegrations?: boolean;
  initialSuccess?: string;
  initialError?: string;
}) {
  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const [integrationsOpen, setIntegrationsOpen] = useState<boolean>(
    initialOpenIntegrations
  );
  const [connectionsState, setConnectionsState] = useState<ConnectionsState | null>(null);
  const [installedSkillIds, setInstalledSkillIds] = useState<string[]>([
    "audit-viral-zero-order",
    "commission-ready-check",
  ]);
  const [statusMsg, setStatusMsg] = useState<string>(initialSuccess);
  const [modalErrorMsg, setModalErrorMsg] = useState<string>(initialError);

  async function loadChat(sessionId?: string) {
    const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
    const res = await fetch(`/api/chat${query}`);
    if (res.ok) {
      const json = (await res.json()) as {
        sessions: ChatSessionItem[];
        activeSessionId: string | null;
        messages: ChatMessageItem[];
      };
      setSessions(json.sessions);
      setActiveSessionId(json.activeSessionId);
      setMessages(json.messages);
    }
  }

  async function loadConnections() {
    const res = await fetch("/api/connections");
    if (res.ok) {
      const json = (await res.json()) as ConnectionsState;
      setConnectionsState(json);
    }
  }

  useEffect(() => {
    loadChat();
    loadConnections();
    try {
      const saved = window.localStorage.getItem(SKILLS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        if (Array.isArray(parsed)) setInstalledSkillIds(parsed);
      }
    } catch {
      // ignore storage read error
    }
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  function handleToggleSkill(skillId: string) {
    setInstalledSkillIds((prev) => {
      const next = prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : [...prev, skillId];
      try {
        window.localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage write error
      }
      return next;
    });
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError("");
    setInput("");

    const optimisticUser: ChatMessageItem = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId ?? undefined,
          message: trimmed,
        }),
      });
      const json = (await res.json()) as {
        sessionId?: string;
        message?: ChatMessageItem;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Gagal memproses chat AI");
      }

      if (json.sessionId) {
        await loadChat(json.sessionId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim pesan");
    } finally {
      setSending(false);
    }
  }

  function handleRunSkill(skill: AiSkillItem) {
    setIntegrationsOpen(false);
    sendMessage(skill.prompt);
  }

  async function handleDeleteSession(id: string) {
    await fetch(`/api/chat?sessionId=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadChat();
  }

  function handleNewChat() {
    setActiveSessionId(null);
    setMessages([]);
    setError("");
  }

  const displayConnected = Boolean(
    connectionsState?.connections.find((c) => c.provider === "tiktok_display")
  );
  const shopConnected = Boolean(
    connectionsState?.connections.find((c) => c.provider === "tiktok_shop_creator")
  );
  const hasOrders = (connectionsState?.stats.orderCount ?? 0) > 0;
  const connectedCount =
    (displayConnected ? 1 : 0) +
    (shopConnected ? 1 : 0) +
    (hasOrders && !shopConnected ? 1 : 0);

  const activeSkills = KURMABOT_SKILLS.filter((s) =>
    installedSkillIds.includes(s.id)
  );
  const quickSkills = activeSkills.length > 0 ? activeSkills : KURMABOT_SKILLS;

  return (
    <>
      <div className="grid h-[calc(100vh-8rem)] gap-4 lg:grid-cols-[260px_1fr]">
        {/* Session List */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
          <button
            type="button"
            onClick={handleNewChat}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>Chat Analisis Baru</span>
          </button>

          <div className="flex-1 space-y-1 overflow-y-auto">
            {sessions.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-slate-400">
                Belum ada riwayat chat.
              </p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs ${
                    activeSessionId === s.id
                      ? "bg-emerald-50 font-semibold text-emerald-800"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadChat(s.id)}
                    className="flex-1 truncate text-left"
                  >
                    {s.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSession(s.id)}
                    className="ml-1 hidden rounded p-1 text-slate-400 hover:text-rose-600 group-hover:block"
                    title="Hapus chat"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => setIntegrationsOpen(true)}
            className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <span className="inline-flex items-center gap-2">
              <LayoutGrid className="h-4 w-4 text-emerald-600" />
              <span>Integrasi &amp; Skill</span>
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200">
              {connectedCount} aktif
            </span>
          </button>
        </div>

        {/* Main Chat Panel */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <Bot className="h-5 w-5 text-emerald-600" />
              <div>
                <h1 className="text-sm font-bold text-slate-900">
                  Kurmabot Decision AI
                </h1>
                <p className="text-xs text-slate-500">
                  Terhubung ke data video, order &amp; komisi Anda
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 sm:inline-flex">
                <Sparkles className="h-3 w-3" />
                Tool Calling Aktif
              </span>
              <button
                type="button"
                onClick={() => setIntegrationsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    connectedCount > 0 ? "bg-emerald-500" : "bg-amber-400"
                  }`}
                />
                <span>Integrasi ({connectedCount} tersambung)</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          {/* Status Banner from OAuth Redirect */}
          {(statusMsg || modalErrorMsg) && !integrationsOpen && (
            <div
              className={`mx-5 mt-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
                modalErrorMsg
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {modalErrorMsg || statusMsg}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="mx-auto max-w-xl py-6 text-center">
                <Bot className="mx-auto h-10 w-10 text-emerald-600" />
                <h2 className="mt-3 text-base font-bold text-slate-900">
                  Tanyakan apa saja soal performa TikTok &amp; Affiliate Anda
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Kurmabot mengecek angka riil di database sebelum memberi saran aksi.
                </p>

                {connectedCount === 0 && (
                  <button
                    type="button"
                    onClick={() => setIntegrationsOpen(true)}
                    className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Sambungkan Akun TikTok / Seller Center / CSV</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}

                <div className="mt-5 grid gap-2 text-left sm:grid-cols-2">
                  {quickSkills.map((skill) => (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => sendMessage(skill.prompt)}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
                    >
                      <div className="text-xs font-semibold text-slate-900">
                        {skill.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {skill.flow}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                let toolsUsed: Array<{ name: string }> = [];
                if (m.toolCallsJson) {
                  try {
                    toolsUsed = JSON.parse(m.toolCallsJson) as Array<{ name: string }>;
                  } catch {
                    toolsUsed = [];
                  }
                }

                return (
                  <div
                    key={m.id}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        m.role === "user"
                          ? "max-w-[85%] rounded-tr-sm bg-emerald-600 text-white"
                          : "max-w-[95%] rounded-tl-sm border border-slate-200 bg-slate-50 text-slate-800"
                      }`}
                    >
                      {toolsUsed.length > 0 && (
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {toolsUsed.map((t, idx) => (
                            <span
                              key={`${t.name}-${idx}`}
                              className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
                            >
                              <Database className="h-2.5 w-2.5 text-emerald-600" />
                              {t.name}
                            </span>
                          ))}
                        </div>
                      )}
                      <MarkdownMessage content={m.content} isUser={m.role === "user"} />
                    </div>
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                  Sedang membaca database &amp; menyusun analisis...
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                {error}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="border-t border-slate-200 p-3.5"
          >
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIntegrationsOpen(true)}
                title="Buka Integrasi & Skill"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pesan ke Kurmabot..."
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>Kirim</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <IntegrationsModal
        open={integrationsOpen}
        onClose={() => setIntegrationsOpen(false)}
        connectionsState={connectionsState}
        installedSkillIds={installedSkillIds}
        onToggleSkill={handleToggleSkill}
        onRunSkill={handleRunSkill}
        onRefreshConnections={loadConnections}
        statusMsg={statusMsg}
        errorMsg={modalErrorMsg}
        setStatusMsg={setStatusMsg}
        setErrorMsg={setModalErrorMsg}
      />
    </>
  );
}
