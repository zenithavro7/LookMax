import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function BrandHeader({ right }: { right?: React.ReactNode }) {
  return (
    <header className="border-b border-onyx-900/10 dark:border-ivory-50/10">
      <div className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-3 group">
          <span className="relative h-9 w-9 rounded-sm border border-gold-500/60 bg-gradient-to-br from-gold-300 to-gold-600 flex items-center justify-center shadow-sm">
            <span className="font-serif text-onyx-900 text-lg leading-none">M</span>
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-serif text-xl tracking-wide">MetaFace</span>
            <span className="text-[10px] uppercase tracking-[0.32em] muted">Maison d'Esthétique</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {right}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
