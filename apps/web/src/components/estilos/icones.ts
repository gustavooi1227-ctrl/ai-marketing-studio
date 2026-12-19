import {
  AudioWaveform, BadgePercent, Captions, Clapperboard, Columns2, Droplet, Link2, ListOrdered, MessageSquareQuote,
  Mic, Music, ShieldCheck, Stamp, Tag, Truck, Type, ZoomIn, type LucideIcon,
} from "lucide-react";

export const ICONE_ELEMENTO: Record<string, LucideIcon> = {
  depoimento: MessageSquareQuote, comparacao: Columns2, detalhe: ZoomIn, garantia: ShieldCheck, entrega: Truck, bastidores: Clapperboard,
  legendas: Captions, gancho_grande: Type, numeracao: ListOrdered,
  preco: Tag, oferta: BadgePercent, logo: Stamp, marca_dagua: Droplet, link: Link2,
  narracao: Mic, musica: Music, efeitos: AudioWaveform,
};
