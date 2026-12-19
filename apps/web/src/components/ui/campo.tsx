import { useId } from "react";
import { cn } from "@/lib/utils";

const base = "w-full rounded-lg border border-linha bg-fundo px-3 py-2 text-sm text-texto placeholder:text-suave/60 outline-none focus:border-acento";
export const Input = ({ className, ...p }: React.InputHTMLAttributes<HTMLInputElement>) => <input className={cn(base, "h-10", className)} {...p} />;
export const Textarea = ({ className, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea className={cn(base, "min-h-24", className)} {...p} />;
export const Select = ({ className, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) => <select className={cn(base, "h-10", className)} {...p} />;

/** Rótulo ligado ao controle (acessível). */
export function Campo({ rotulo, children, className }: { rotulo: string; children: (id: string) => React.ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-suave">{rotulo}</label>
      {children(id)}
    </div>
  );
}
