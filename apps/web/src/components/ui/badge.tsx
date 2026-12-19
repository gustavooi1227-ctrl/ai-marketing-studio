import { cn } from "@/lib/utils";
export function Badge({ className, ativo, ...p }: React.HTMLAttributes<HTMLSpanElement> & { ativo?: boolean }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap", ativo ? "border-acento bg-acento text-fundo" : "border-linha text-suave", className)} {...p} />;
}
