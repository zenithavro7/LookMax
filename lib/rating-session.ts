import { db } from "@/lib/db";
import { buildParticipantQueue, type ImageRef } from "@/lib/randomization";

async function fetchEligibleImages(userGender: string): Promise<ImageRef[]> {
  const where =
    userGender === "OTHER"
      ? { status: "APPROVED" }
      : { status: "APPROVED", celebrity: { gender: userGender } };

  const images = await db.image.findMany({
    where,
    select: {
      id: true,
      celebrityId: true,
      _count: { select: { ratings: true } },
    },
  });

  return images.map((i) => ({
    id: i.id,
    celebrityId: i.celebrityId,
    ratingCount: i._count.ratings,
  }));
}

export async function ensureRatingSession(userId: string, userGender: string) {
  const refs = await fetchEligibleImages(userGender);
  let session = await db.ratingSession.findUnique({ where: { userId } });

  if (!session) {
    const queue = refs.length > 0 ? buildParticipantQueue({ userId, images: refs }) : [];
    return db.ratingSession.create({
      data: { userId, queue: JSON.stringify(queue), currentIndex: 0 },
    });
  }

  // Sync: append newly added images to the tail so admin uploads appear
  // without losing the participant's progress. Drop deleted images.
  const existing = parseQueue(session.queue);
  const eligibleIds = new Set(refs.map((r) => r.id));
  const kept = existing.filter((id) => eligibleIds.has(id));
  const droppedBefore = existing.slice(0, session.currentIndex).filter((id) => !eligibleIds.has(id)).length;
  const missing = refs.filter((r) => !existing.includes(r.id));

  if (missing.length === 0 && kept.length === existing.length) {
    return session;
  }

  // Interleave new images with existing tail using the same queue builder,
  // seeded so the result is deterministic per user.
  const tailStart = Math.max(0, session.currentIndex - droppedBefore);
  const head = kept.slice(0, tailStart);
  const tailIds = new Set(kept.slice(tailStart));
  const tailRefs = refs.filter((r) => tailIds.has(r.id) || missing.some((m) => m.id === r.id));
  const rebuiltTail = tailRefs.length > 0 ? buildParticipantQueue({ userId, images: tailRefs }) : [];
  const newQueue = [...head, ...rebuiltTail];

  session = await db.ratingSession.update({
    where: { userId },
    data: {
      queue: JSON.stringify(newQueue),
      currentIndex: Math.min(session.currentIndex - droppedBefore, newQueue.length),
    },
  });
  return session;
}

export function parseQueue(queueJson: string): string[] {
  try {
    const parsed = JSON.parse(queueJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
