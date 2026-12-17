import { NextResponse } from "next/server";
import { z } from "zod";
import { runDecisionChat } from "@/lib/ai-engine";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const chatInputSchema = z.object({
  sessionId: z.string().optional(),
  message: z.string().trim().min(1, "Pesan tidak boleh kosong").max(4000),
});

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");

  const sessions = await prisma.chatSession.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  const activeId = sessionId || sessions[0]?.id || null;
  const messages = activeId
    ? await prisma.chatMessage.findMany({
        where: { sessionId: activeId, session: { userId: user.id } },
        orderBy: { createdAt: "asc" },
      })
    : [];

  return NextResponse.json({ sessions, activeSessionId: activeId, messages });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = chatInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Pesan tidak valid" },
        { status: 400 }
      );
    }

    let session = parsed.data.sessionId
      ? await prisma.chatSession.findFirst({
          where: { id: parsed.data.sessionId, userId: user.id },
        })
      : null;

    if (!session) {
      session = await prisma.chatSession.create({
        data: {
          userId: user.id,
          title: parsed.data.message.slice(0, 60),
        },
      });
    }

    const previousMessages = await prisma.chatMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: "asc" },
      take: 20,
    });

    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: "user",
        content: parsed.data.message,
      },
    });

    const aiResult = await runDecisionChat({
      userId: user.id,
      history: previousMessages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      })),
      userMessage: parsed.data.message,
    });

    const assistantMsg = await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: "assistant",
        content: aiResult.reply,
        toolCallsJson:
          aiResult.toolCalls.length > 0 ? JSON.stringify(aiResult.toolCalls) : null,
      },
    });

    await prisma.chatSession.update({
      where: { id: session.id },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({
      sessionId: session.id,
      message: assistantMsg,
      toolCalls: aiResult.toolCalls,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memproses chat AI";
    console.error("Chat error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId wajib diisi" }, { status: 400 });
  }

  await prisma.chatSession.deleteMany({
    where: { id: sessionId, userId: user.id },
  });

  return NextResponse.json({ ok: true });
}
