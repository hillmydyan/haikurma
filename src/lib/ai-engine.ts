import {
  getCommissionAndWithdrawalStatus,
  getProductPerformance,
  getSalesSummary,
  getUnderperformingViralVideos,
  getVideoPerformanceList,
} from "@/lib/analytics";

export interface ExecutedToolCall {
  name: string;
  args: Record<string, unknown>;
}

interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, { type: string; description: string; enum?: string[] }>;
    required?: string[];
  };
}

const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: "get_sales_summary",
    description:
      "Mengambil ringkasan penjualan affiliate (GMV, total order, komisi pending, komisi settled, komisi batal, breakdown video vs showcase, dan total views) dalam rentang tanggal tertentu.",
    parameters: {
      type: "object",
      properties: {
        startDate: {
          type: "string",
          description: "Tanggal awal format YYYY-MM-DD (opsional, default 30 hari terakhir)",
        },
        endDate: {
          type: "string",
          description: "Tanggal akhir format YYYY-MM-DD (opsional, default hari ini)",
        },
      },
    },
  },
  {
    name: "get_top_videos",
    description:
      "Mengambil daftar video kreator beserta views, likes, jumlah order teratribusi, GMV, komisi, dan RPM (komisi per 1000 views).",
    parameters: {
      type: "object",
      properties: {
        sortBy: {
          type: "string",
          description: "Urutkan berdasarkan metrik tertentu",
          enum: ["commission", "views", "orders", "rpm"],
        },
        startDate: { type: "string", description: "YYYY-MM-DD (opsional)" },
        endDate: { type: "string", description: "YYYY-MM-DD (opsional)" },
        limit: { type: "number", description: "Maksimal jumlah video (default 10)" },
      },
    },
  },
  {
    name: "get_underperforming_viral_videos",
    description:
      "Mencari video dengan views tinggi namun order masih sangat sedikit atau nol, untuk mengevaluasi masalah CTA atau kecocokan produk.",
    parameters: {
      type: "object",
      properties: {
        minViews: {
          type: "number",
          description: "Minimal views untuk dianggap ramai (default 1000)",
        },
        maxOrders: {
          type: "number",
          description: "Maksimal order (default 0)",
        },
      },
    },
  },
  {
    name: "get_product_performance",
    description:
      "Menganalisis performa produk dari Video dan Showcase: order total, order batal, persentase retur/refund, GMV, komisi bersih, pending, dan settled.",
    parameters: {
      type: "object",
      properties: {
        startDate: { type: "string", description: "YYYY-MM-DD (opsional)" },
        endDate: { type: "string", description: "YYYY-MM-DD (opsional)" },
        limit: { type: "number", description: "Maksimal produk (default 15)" },
      },
    },
  },
  {
    name: "get_commission_and_withdrawal_status",
    description:
      "Mengambil status saldo komisi kreator secara keseluruhan: komisi pending, komisi settled kumulatif, komisi batal, total yang sudah dicatat ditarik, sisa estimasi saldo siap tarik, dan riwayat penarikan terbaru.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
];

function defaultStartDateDaysAgo(days = 365): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

async function executeTool(
  userId: string,
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  const startDate =
    typeof args.startDate === "string" && args.startDate.trim()
      ? args.startDate
      : defaultStartDateDaysAgo(365);
  const endDate =
    typeof args.endDate === "string" && args.endDate.trim()
      ? args.endDate
      : undefined;

  switch (name) {
    case "get_sales_summary":
      return getSalesSummary(userId, startDate, endDate);
    case "get_top_videos":
      return getVideoPerformanceList({
        userId,
        startStr: startDate,
        endStr: endDate,
        sortBy:
          args.sortBy === "views" ||
          args.sortBy === "orders" ||
          args.sortBy === "rpm" ||
          args.sortBy === "commission"
            ? args.sortBy
            : "commission",
        limit: typeof args.limit === "number" ? args.limit : 10,
      });
    case "get_underperforming_viral_videos":
      return getUnderperformingViralVideos({
        userId,
        minViews: typeof args.minViews === "number" ? args.minViews : 1000,
        maxOrders: typeof args.maxOrders === "number" ? args.maxOrders : 0,
      });
    case "get_product_performance":
      return getProductPerformance({
        userId,
        startStr: startDate,
        endStr: endDate,
        limit: typeof args.limit === "number" ? args.limit : 15,
      });
    case "get_commission_and_withdrawal_status":
      return getCommissionAndWithdrawalStatus(userId);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function buildSystemPrompt(): string {
  const today = new Date().toISOString().slice(0, 10);
  return `Kamu adalah **Kurmabot AI**, asisten analitik dan pengambilan keputusan khusus untuk kreator TikTok Affiliate (fokus Fase 1: Video & Showcase).
Tanggal hari ini: ${today}.

ATURAN WAJIB:
1. SELALU panggil tool yang relevan sebelum menjawab pertanyaan tentang angka penjualan, komisi, saldo siap tarik, views video, atau performa produk. DILARANG mengarang atau menebak angka.
2. Jika user tidak menyebut rentang tanggal spesifik, JANGAN batasi hanya 7 atau 30 hari — biarkan startDate kosong agar seluruh data historis (1 tahun terakhir) ikut terbaca.
3. Jika data di database masih kosong (0 order atau 0 video), katakan dengan jujur bahwa data belum tersedia dan arahkan user ke tombol **Integrasi** di pojok kanan atas untuk menyambungkan akun TikTok, Seller Center, atau upload laporan CSV Affiliate.
4. Gunakan format mata uang Rupiah yang rapi (contoh: Rp 1.250.000) dan angka ribuan bertitik.
5. SELALU sajikan data ringkasan metrik, daftar video, maupun daftar produk dalam bentuk **tabel Markdown** yang rapi dan terstruktur (misal kolom: \`Video | Upload | Views | Likes | Komentar | Share | Order | Komisi | RPM\`), diikuti poin insight singkat dan **Rekomendasi Aksi Konkret**.`;
}

export interface ChatTurnMessage {
  role: "user" | "assistant";
  content: string;
}

export async function runDecisionChat(params: {
  userId: string;
  history: ChatTurnMessage[];
  userMessage: string;
}): Promise<{ reply: string; toolCalls: ExecutedToolCall[] }> {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  const apiKey = process.env.AI_API_KEY?.trim();

  if (!apiKey) {
    return {
      reply:
        "AI belum dikonfigurasi (`AI_API_KEY` kosong di environment). Silakan isi `AI_API_KEY` untuk Gemini API atau 9Router OpenClaw terlebih dahulu.",
      toolCalls: [],
    };
  }

  if (provider === "openai_compatible") {
    return runOpenAiCompatibleLoop(params, apiKey);
  }
  return runGeminiLoop(params, apiKey);
}

async function runGeminiLoop(
  params: { userId: string; history: ChatTurnMessage[]; userMessage: string },
  apiKey: string
): Promise<{ reply: string; toolCalls: ExecutedToolCall[] }> {
  const model = process.env.AI_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const contents: Array<{
    role: "user" | "model";
    parts: Array<Record<string, unknown>>;
  }> = [
    ...params.history.slice(-10).map((m) => ({
      role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
      parts: [{ text: m.content }],
    })),
    {
      role: "user",
      parts: [{ text: params.userMessage }],
    },
  ];

  const executedCalls: ExecutedToolCall[] = [];

  for (let step = 0; step < 5; step++) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt() }] },
        contents,
        tools: [{ functionDeclarations: TOOL_DEFINITIONS }],
      }),
    });

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string;
            functionCall?: { name: string; args?: Record<string, unknown> };
          }>;
        };
      }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      throw new Error(json.error?.message || `Gemini API error (${res.status})`);
    }

    const parts = json.candidates?.[0]?.content?.parts ?? [];
    const functionCalls = parts.filter((p) => p.functionCall);

    if (functionCalls.length === 0) {
      const text = parts
        .map((p) => p.text)
        .filter(Boolean)
        .join("\n")
        .trim();
      return {
        reply: text || "Maaf, saya belum bisa menyusun respons dari data saat ini.",
        toolCalls: executedCalls,
      };
    }

    contents.push({ role: "model", parts });

    const responseParts: Array<Record<string, unknown>> = [];
    for (const part of functionCalls) {
      const fc = part.functionCall!;
      const args = fc.args ?? {};
      executedCalls.push({ name: fc.name, args });
      const result = await executeTool(params.userId, fc.name, args);
      responseParts.push({
        functionResponse: {
          name: fc.name,
          response: { result },
        },
      });
    }

    contents.push({ role: "user", parts: responseParts });
  }

  return {
    reply: "Analisis selesai diproses, namun melebihi batas langkah tool. Silakan coba pertanyaan lebih spesifik.",
    toolCalls: executedCalls,
  };
}

async function runOpenAiCompatibleLoop(
  params: { userId: string; history: ChatTurnMessage[]; userMessage: string },
  apiKey: string
): Promise<{ reply: string; toolCalls: ExecutedToolCall[] }> {
  const baseUrl = (process.env.AI_BASE_URL?.trim() || "http://localhost:20128/v1").replace(
    /\/+$/,
    ""
  );
  const model = process.env.AI_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `${baseUrl}/chat/completions`;

  const messages: Array<Record<string, unknown>> = [
    { role: "system", content: buildSystemPrompt() },
    ...params.history.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: "user", content: params.userMessage },
  ];

  const tools = TOOL_DEFINITIONS.map((t) => ({
    type: "function",
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));

  const executedCalls: ExecutedToolCall[] = [];

  for (let step = 0; step < 5; step++) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        tools,
        tool_choice: "auto",
        stream: false,
      }),
    });

    const json = (await res.json()) as {
      choices?: Array<{
        message?: {
          role?: string;
          content?: string | null;
          tool_calls?: Array<{
            id: string;
            type: string;
            function: { name: string; arguments: string };
          }>;
        };
      }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      throw new Error(json.error?.message || `AI endpoint error (${res.status})`);
    }

    const msg = json.choices?.[0]?.message;
    const toolCalls = msg?.tool_calls ?? [];

    if (toolCalls.length === 0) {
      return {
        reply:
          msg?.content?.trim() ||
          "Maaf, saya belum bisa menyusun respons dari data saat ini.",
        toolCalls: executedCalls,
      };
    }

    messages.push({
      role: "assistant",
      content: msg?.content ?? null,
      tool_calls: toolCalls,
    });

    for (const tc of toolCalls) {
      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
      } catch {
        parsedArgs = {};
      }
      executedCalls.push({ name: tc.function.name, args: parsedArgs });
      const result = await executeTool(params.userId, tc.function.name, parsedArgs);
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify(result),
      });
    }
  }

  return {
    reply: "Analisis selesai diproses, namun melebihi batas langkah tool. Silakan coba pertanyaan lebih spesifik.",
    toolCalls: executedCalls,
  };
}
