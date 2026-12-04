import { BrandMark } from "@/components/brand-mark";

export default function Loading() {
  return (
    <main className="grid min-h-svh place-items-center px-4">
      <div className="grid justify-items-center gap-3">
        <BrandMark size={48} />
        <p role="status" className="text-sm text-muted-foreground">Loading Y4 Accounts…</p>
      </div>
    </main>
  );
}
