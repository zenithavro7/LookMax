import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

export async function saveUpload(file: File, subdir = ""): Promise<string> {
  const dir = path.join(UPLOAD_DIR, subdir);
  await fs.mkdir(dir, { recursive: true });
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const name = `${crypto.randomUUID()}.${ext || "jpg"}`;
  const fullPath = path.join(dir, name);
  const buf = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(fullPath, buf);
  const rel = path.join("uploads", subdir, name).split(path.sep).join("/");
  return `/${rel}`;
}

export async function deleteUpload(publicUrl: string): Promise<void> {
  if (!publicUrl.startsWith("/uploads/")) return;
  const full = path.join(process.cwd(), "public", publicUrl.replace(/^\//, ""));
  await fs.unlink(full).catch(() => {});
}
