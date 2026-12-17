import { NextResponse } from "next/server";
import { z } from "zod";
import { getCommissionAndWithdrawalStatus } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createWithdrawalSchema = z.object({
  amount: z.number().positive("Nominal penarikan harus lebih dari 0"),
  withdrawnAt: z.string().min(1, "Tanggal penarikan wajib diisi"),
  destination: z.string().trim().min(2, "Tujuan rekening/e-wallet wajib diisi").max(120),
  referenceCode: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(300).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = await getCommissionAndWithdrawalStatus(user.id);
  return NextResponse.json(status);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createWithdrawalSchema.safeParse({
      ...body,
      amount: Number(body.amount),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data penarikan tidak valid" },
        { status: 400 }
      );
    }

    const withdrawnAt = new Date(parsed.data.withdrawnAt);
    if (Number.isNaN(withdrawnAt.getTime())) {
      return NextResponse.json({ error: "Format tanggal tidak valid" }, { status: 400 });
    }

    const created = await prisma.withdrawal.create({
      data: {
        userId: user.id,
        amount: parsed.data.amount,
        withdrawnAt,
        destination: parsed.data.destination,
        referenceCode: parsed.data.referenceCode || null,
        notes: parsed.data.notes || null,
      },
    });

    return NextResponse.json({ withdrawal: created }, { status: 201 });
  } catch (err) {
    console.error("Create withdrawal error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan catatan penarikan" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
  }

  await prisma.withdrawal.deleteMany({
    where: { id, userId: user.id },
  });

  return NextResponse.json({ ok: true });
}
