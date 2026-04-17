"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { saveUpload, deleteUpload } from "@/lib/storage";

const SLOT_COUNT = 5;

const addSchema = z.object({
  celebrityId: z.string().min(1),
  photoUrl: z.string().url().optional().or(z.literal("")),
});

export async function addImageAction(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = addSchema.safeParse({
    celebrityId: formData.get("celebrityId"),
    photoUrl: formData.get("photoUrl") ?? "",
  });
  if (!parsed.success) redirect("/admin");
  const { celebrityId, photoUrl } = parsed.data;

  const count = await db.image.count({ where: { celebrityId } });
  if (count >= SLOT_COUNT) {
    redirect(`/admin/celebrity/${celebrityId}?error=${encodeURIComponent("All 5 slots are full")}`);
  }

  const file = formData.get("photo");
  let url: string;
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith("image/")) {
      redirect(`/admin/celebrity/${celebrityId}?error=${encodeURIComponent("Not an image")}`);
    }
    url = await saveUpload(file, "celebrities");
  } else if (photoUrl) {
    url = photoUrl;
  } else {
    redirect(`/admin/celebrity/${celebrityId}?error=${encodeURIComponent("Upload a file or paste a URL")}`);
  }

  await db.image.create({
    data: {
      celebrityId,
      uploadedById: admin.id,
      url: url!,
      status: "APPROVED",
    },
  });
  revalidatePath("/rate");
  revalidatePath("/dashboard");
  revalidatePath(`/admin/celebrity/${celebrityId}`);
  redirect(`/admin/celebrity/${celebrityId}?ok=1`);
}

export async function deleteImageAction(formData: FormData) {
  await requireAdmin();
  const imageId = String(formData.get("imageId") ?? "");
  const celebrityId = String(formData.get("celebrityId") ?? "");
  if (!imageId || !celebrityId) redirect("/admin");

  const img = await db.image.findUnique({ where: { id: imageId }, select: { url: true } });
  if (img?.url) await deleteUpload(img.url);
  await db.image.delete({ where: { id: imageId } }).catch(() => {});
  revalidatePath("/rate");
  revalidatePath("/dashboard");
  revalidatePath(`/admin/celebrity/${celebrityId}`);
  redirect(`/admin/celebrity/${celebrityId}?ok=1`);
}

export async function deleteCelebrityAction(formData: FormData) {
  await requireAdmin();
  const celebrityId = String(formData.get("celebrityId") ?? "");
  if (!celebrityId) redirect("/admin");

  const imgs = await db.image.findMany({ where: { celebrityId }, select: { url: true } });
  for (const i of imgs) await deleteUpload(i.url);
  await db.celebrity.delete({ where: { id: celebrityId } }).catch(() => {});
  redirect("/admin");
}
