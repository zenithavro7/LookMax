"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { setBatchRemaining } from "@/lib/batch";

export async function startBatchAction(formData: FormData) {
  await requireUser();
  const raw = Number(formData.get("size"));
  const size = Number.isFinite(raw) && raw > 0 ? Math.min(raw, 100) : 5;
  setBatchRemaining(size);
  redirect("/rate");
}
