"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveUpload, deleteUpload } from "@/lib/storage";
import { scoreImage, percentile } from "@/lib/beauty-model";

export async function predictAction(formData: FormData) {
  const user = await requireUser();
  const file = formData.get("photo");
  const consent = formData.get("consent") === "1";

  if (!(file instanceof File) || file.size === 0) {
    redirect(`/predict?error=${encodeURIComponent("Please choose a photo")}`);
  }
  if (!file.type.startsWith("image/")) {
    redirect(`/predict?error=${encodeURIComponent("That file is not an image")}`);
  }
  if (file.size > 10 * 1024 * 1024) {
    redirect(`/predict?error=${encodeURIComponent("Max 10MB")}`);
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const score = await scoreImage(bytes);

  // Compute percentile over the average overall-appeal per image (cheap proxy).
  const allRatings = await db.rating.findMany({
    where: { skipped: false },
    select: { overallAppeal: true },
  });
  const distribution = allRatings.map((r) => (r.overallAppeal / 10) * 100);
  const pct = percentile(score.overall, distribution);

  let savedUrl: string | null = null;
  if (consent) {
    const url = await saveUpload(file, "predictions");
    savedUrl = url;
  }

  const prediction = await db.prediction.create({
    data: {
      userId: user.id,
      imageUrl: savedUrl,
      storedConsent: consent,
      overallScore: score.overall,
      subScores: JSON.stringify(score.subScores),
      percentile: pct,
      modelVersion: score.modelVersion,
    },
  });

  // If no consent, we never wrote the file, so nothing to clean up.
  // (The helper is here in case we ever switch to write-then-delete semantics.)
  if (!consent && savedUrl) await deleteUpload(savedUrl);

  redirect(`/predict?id=${prediction.id}`);
}
