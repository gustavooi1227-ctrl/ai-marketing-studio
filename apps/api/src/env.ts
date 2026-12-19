export type Env = {
  // Não secretos (wrangler.jsonc > vars)
  SUPABASE_URL?: string;
  ORIGENS_PERMITIDAS?: string;          // ex.: "https://ai-marketing-studio.pages.dev,http://localhost:5173"
  MP_AMBIENTE?: "sandbox" | "producao"; // produção fica bloqueada sem PERMITIR_PRODUCAO
  PERMITIR_PRODUCAO?: string;
  URL_PUBLICA_API?: string;
  URL_PUBLICA_SITE?: string;
  // Secretos (wrangler secret put)
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_ANON_KEY?: string;
  AGENTE_TOKEN?: string;
  MP_ACCESS_TOKEN?: string;
  MP_WEBHOOK_SECRET?: string;
};
export type Vars = { userId: string; token: string };
