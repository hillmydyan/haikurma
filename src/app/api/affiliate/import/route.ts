import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { parseAffiliateCsv } from "@/lib/csv-affiliate-parser";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let csvText = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!file || !(file instanceof File)) {
        return NextResponse.json({ error: "File CSV wajib diupload" }, { status: 400 });
      }
      csvText = await file.text();
    } else {
      const body = (await req.json()) as { csvText?: string };
      csvText = body.csvText || "";
    }

    if (!csvText.trim()) {
      return NextResponse.json({ error: "Isi CSV kosong" }, { status: 400 });
    }

    const { orders, skippedRows } = parseAffiliateCsv(csvText);
    if (orders.length === 0) {
      return NextResponse.json(
        {
          error:
            "Tidak ada baris order valid yang terbaca. Pastikan header memuat Order ID / ID Pesanan dan Product Name / Nama Produk.",
        },
        { status: 400 }
      );
    }

    let importedCount = 0;
    for (const o of orders) {
      await prisma.affiliateOrder.upsert({
        where: {
          userId_orderId_productId: {
            userId: user.id,
            orderId: o.orderId,
            productId: o.productId,
          },
        },
        update: {
          productName: o.productName,
          shopName: o.shopName,
          contentType: o.contentType,
          videoId: o.videoId,
          contentRef: o.contentRef,
          quantity: o.quantity,
          orderAmount: o.orderAmount,
          commissionRate: o.commissionRate,
          estimatedCommission: o.estimatedCommission,
          actualCommission: o.actualCommission,
          commissionStatus: o.commissionStatus,
          settledAt: o.settledAt,
          source: "csv_import",
        },
        create: {
          userId: user.id,
          orderId: o.orderId,
          productId: o.productId,
          productName: o.productName,
          shopName: o.shopName,
          contentType: o.contentType,
          videoId: o.videoId,
          contentRef: o.contentRef,
          quantity: o.quantity,
          orderAmount: o.orderAmount,
          commissionRate: o.commissionRate,
          estimatedCommission: o.estimatedCommission,
          actualCommission: o.actualCommission,
          commissionStatus: o.commissionStatus,
          orderCreatedAt: o.orderCreatedAt,
          settledAt: o.settledAt,
          source: "csv_import",
        },
      });
      importedCount += 1;
    }

    return NextResponse.json({
      ok: true,
      importedCount,
      skippedRows,
      message: `Berhasil mengimpor ${importedCount} baris order affiliate.`,
    });
  } catch (err) {
    console.error("CSV import error:", err);
    return NextResponse.json(
      { error: "Gagal memproses file CSV affiliate" },
      { status: 500 }
    );
  }
}
