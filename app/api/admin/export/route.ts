import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  await requireAdmin();

  const ratings = await db.rating.findMany({
    include: {
      user: { select: { age: true, gender: true, nationality: true } },
      image: {
        select: {
          url: true,
          celebrity: { select: { name: true, gender: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const header = [
    "ratingId",
    "userId",
    "userAge",
    "userGender",
    "userNationality",
    "imageId",
    "imageUrl",
    "celebrityName",
    "celebrityGender",
    "attractiveness",
    "symmetry",
    "skinQuality",
    "overallAppeal",
    "comment",
    "skipped",
    "createdAt",
  ];

  const rows = ratings.map((r) => [
    r.id,
    r.userId,
    r.user.age,
    r.user.gender,
    r.user.nationality,
    r.imageId,
    r.image.url,
    r.image.celebrity.name,
    r.image.celebrity.gender,
    r.attractiveness,
    r.symmetry,
    r.skinQuality,
    r.overallAppeal,
    r.comment ?? "",
    r.skipped ? "1" : "0",
    r.createdAt.toISOString(),
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => csvCell(String(cell))).join(","))
    .join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="metaface-ratings-${Date.now()}.csv"`,
    },
  });
}

function csvCell(s: string): string {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
