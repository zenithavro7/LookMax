"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parseQueue } from "@/lib/rating-session";
import { readBatchRemaining, setBatchRemaining, TARGET_RATINGS } from "@/lib/batch";

const ratingSchema = z.object({
  imageId: z.string().min(1),
  rating: z.coerce.number().int().min(0).max(10),
  comment: z.string().max(280).optional().default(""),
});

async function advanceAndMaybeExit(opts: {
  hitTarget: boolean;
  queueLength: number;
  nextIndex: number;
}) {
  const batchLeft = readBatchRemaining();
  const nextBatch = batchLeft > 0 ? batchLeft - 1 : 0;
  setBatchRemaining(nextBatch);

  if (opts.hitTarget) redirect("/dashboard?done=target");
  if (opts.nextIndex >= opts.queueLength) redirect("/dashboard");
  if (batchLeft > 0 && nextBatch === 0) redirect("/dashboard?done=batch");
  redirect("/rate");
}

export async function submitRatingAction(formData: FormData) {
  const user = await requireUser();
  const parsed = ratingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/rate");
  const { imageId, rating, comment } = parsed.data;

  const session = await db.ratingSession.findUnique({ where: { userId: user.id } });
  if (!session) redirect("/dashboard");
  const queue = parseQueue(session.queue);
  if (queue[session.currentIndex] !== imageId) redirect("/rate");

  // Single 0-10 score; copy to the 4 legacy sub-score fields for export compat.
  const sub = rating;
  await db.$transaction([
    db.rating.upsert({
      where: { userId_imageId: { userId: user.id, imageId } },
      update: {
        attractiveness: sub,
        symmetry: sub,
        skinQuality: sub,
        overallAppeal: rating,
        comment: comment || null,
        skipped: false,
      },
      create: {
        userId: user.id,
        imageId,
        attractiveness: sub,
        symmetry: sub,
        skinQuality: sub,
        overallAppeal: rating,
        comment: comment || null,
      },
    }),
    db.ratingSession.update({
      where: { userId: user.id },
      data: {
        currentIndex: session.currentIndex + 1,
        completedAt: session.currentIndex + 1 >= queue.length ? new Date() : null,
      },
    }),
  ]);

  const totalRated = await db.rating.count({
    where: { userId: user.id, skipped: false },
  });

  await advanceAndMaybeExit({
    hitTarget: totalRated >= TARGET_RATINGS,
    queueLength: queue.length,
    nextIndex: session.currentIndex + 1,
  });
}

export async function skipRatingAction(formData: FormData) {
  const user = await requireUser();
  const imageId = String(formData.get("imageId") ?? "");
  const session = await db.ratingSession.findUnique({ where: { userId: user.id } });
  if (!session) redirect("/dashboard");
  const queue = parseQueue(session.queue);
  if (queue[session.currentIndex] !== imageId) redirect("/rate");

  await db.$transaction([
    db.rating.upsert({
      where: { userId_imageId: { userId: user.id, imageId } },
      update: { skipped: true },
      create: {
        userId: user.id,
        imageId,
        attractiveness: 0,
        symmetry: 0,
        skinQuality: 0,
        overallAppeal: 0,
        skipped: true,
      },
    }),
    db.ratingSession.update({
      where: { userId: user.id },
      data: {
        currentIndex: session.currentIndex + 1,
        completedAt: session.currentIndex + 1 >= queue.length ? new Date() : null,
      },
    }),
  ]);

  // Skip doesn't count toward the 100-target; still decrement batch.
  await advanceAndMaybeExit({
    hitTarget: false,
    queueLength: queue.length,
    nextIndex: session.currentIndex + 1,
  });
}
