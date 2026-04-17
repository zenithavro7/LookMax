"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(1).max(100),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
});

export async function createCelebrityAction(formData: FormData) {
  await requireAdmin();
  const parsed = schema.safeParse({
    name: formData.get("name"),
    gender: formData.get("gender"),
  });
  if (!parsed.success) {
    redirect(`/admin/celebrity/new?error=${encodeURIComponent("Invalid input")}`);
  }
  const existing = await db.celebrity.findUnique({
    where: { name_gender: parsed.data },
  });
  if (existing) {
    redirect(`/admin/celebrity/${existing.id}`);
  }
  const created = await db.celebrity.create({ data: parsed.data });
  redirect(`/admin/celebrity/${created.id}`);
}
