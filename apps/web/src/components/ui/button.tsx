import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const botao = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variante: {
        primario: "bg-acento text-fundo hover:bg-acento/85",
        claro: "bg-texto text-fundo hover:bg-texto/85",
        contorno: "border border-linha bg-transparent hover:bg-grafite-2",
        fantasma: "hover:bg-grafite-2 text-suave hover:text-texto",
        perigo: "text-red-400 hover:bg-red-500/10",
      },
      tamanho: { p: "h-8 px-3 text-xs", m: "h-10 px-4", g: "h-12 px-6 text-base" },
    },
    defaultVariants: { variante: "primario", tamanho: "m" },
  },
);

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof botao>;
export function Button({ className, variante, tamanho, type = "button", ...p }: Props) {
  return <button type={type} className={cn(botao({ variante, tamanho }), className)} {...p} />;
}
