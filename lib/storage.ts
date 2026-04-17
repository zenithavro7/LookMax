import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const USE_BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;
const LOCAL_DIR = path.join(process.cwd(), "public", "uploads");

function safeExt(filename: string): string {
  const raw = (filename.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  return raw || "jpg";
}

export async function saveUpload(file: File, subdir = ""): Promise<string> {
  const ext = safeExt(file.name);
  const key = `${subdir ? subdir + "/" : ""}${crypto.randomUUID()}.${ext}`;

  if (USE_BLOB) {
    const { put } = await import("@vercel/blob");
    const { url } = await put(key, file, {
      access: "public",
      contentType: file.type || "application/octet-stream",
      addRandomSuffix: false,
    });
    return url;
  }

  const dir = path.join(LOCAL_DIR, subdir);
  await fs.mkdir(dir, { recursive: true });
  const fullPath = path.join(LOCAL_DIR, key);
  const buf = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(fullPath, buf);
  return `/uploads/${key}`;
}

export async function deleteUpload(publicUrl: string): Promise<void> {
  if (!publicUrl) return;

  if (/^https?:\/\//i.test(publicUrl)) {
    if (!USE_BLOB) return; // external URL (e.g. picsum seed), nothing to clean
    try {
      const { del } = await import("@vercel/blob");
      await del(publicUrl);
    } catch {
      // ignore — file may already be gone
    }
    return;
  }

  if (publicUrl.startsWith("/uploads/")) {
    const full = path.join(process.cwd(), "public", publicUrl.replace(/^\//, ""));
    await fs.unlink(full).catch(() => {});
  }
}
