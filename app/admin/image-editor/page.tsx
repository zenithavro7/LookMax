import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { BrandHeader } from "@/components/brand";
import { ImageEditor } from "./editor-client";

export default async function ImageEditorPage() {
  await requireAdmin();
  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 pb-14 space-y-6">
        <Link href="/admin" className="text-sm muted hover:underline">← Admin</Link>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Image editor</h1>
          <p className="muted text-sm mt-1">
            Basic tools: rotate, flip, crop, brightness, contrast, remove background.
            Runs entirely in your browser. Download the edited image and upload it to a celebrity slot.
          </p>
        </div>
        <ImageEditor />
      </main>
    </div>
  );
}
