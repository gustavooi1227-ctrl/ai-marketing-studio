import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Campo, Input } from "@/components/ui/campo";
import { supabase } from "@/lib/nuvem";
import { cn } from "@/lib/utils";

type Modo = "entrar" | "criar" | "recuperar";
const TRADUZ: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha incorretos.",
  "Email not confirmed": "Confirme seu e-mail pelo link que enviamos.",
  "User already registered": "Já existe uma conta com este e-mail.",
};

export default function Entrar() {
  const nav = useNavigate();
  const [modo, setModo] = useState<Modo>("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nome, setNome] = useState("");
  const [aceite, setAceite] = useState(false);
  const [estado, setEstado] = useState<{ ocupado?: boolean; erro?: string; ok?: string }>({});

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEstado({ ocupado: true });
    try {
      const sb = await supabase();
      if (modo === "entrar") {
        const { error } = await sb.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        nav("/app/conta");
      } else if (modo === "criar") {
        const { error, data } = await sb.auth.signUp({ email, password: senha, options: { data: { nome }, emailRedirectTo: `${location.origin}/app/conta` } });
        if (error) throw error;
        if (data.session) nav("/app/conta"); else setEstado({ ok: "Conta criada. Confirme pelo link enviado ao seu e-mail." });
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/redefinir-senha` });
        if (error) throw error;
        setEstado({ ok: "Se o e-mail tiver conta, enviamos o link para criar uma nova senha." });
      }
    } catch (x) {
      const m = (x as Error).message;
      setEstado({ erro: TRADUZ[m] ?? m });
    }
  }

  const abas: [Modo, string][] = [["entrar", "Entrar"], ["criar", "Criar conta"]];
  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <Card>
        {modo !== "recuperar" ? (
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-fundo p-1" role="tablist">
            {abas.map(([m, t]) => <button key={m} role="tab" aria-selected={modo === m} type="button" onClick={() => { setModo(m); setEstado({}); }}
              className={cn("rounded-md py-2 text-sm", modo === m ? "bg-grafite-2 text-texto" : "text-suave")}>{t}</button>)}
          </div>
        ) : <h1 className="mb-6 text-lg font-medium">Recuperar senha</h1>}
        <form onSubmit={enviar} className="space-y-4">
          {modo === "criar" && <Campo rotulo="Nome">{(id) => <Input id={id} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />}</Campo>}
          <Campo rotulo="E-mail">{(id) => <Input id={id} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Campo>
          {modo !== "recuperar" && <Campo rotulo="Senha">{(id) => <Input id={id} type="password" required minLength={8} autoComplete={modo === "criar" ? "new-password" : "current-password"} value={senha} onChange={(e) => setSenha(e.target.value)} />}</Campo>}
          {modo === "criar" && (
            <label className="flex gap-2 text-xs text-suave">
              <input type="checkbox" required checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-0.5 accent-[var(--color-acento)]" />
              <span>Li e aceito os <Link to="/termos" className="text-acento underline">termos de uso</Link> e a <Link to="/privacidade" className="text-acento underline">política de privacidade</Link>.</span>
            </label>
          )}
          {estado.erro && <p role="alert" className="text-sm text-red-400">{estado.erro}</p>}
          {estado.ok && <p role="status" className="text-sm text-acento">{estado.ok}</p>}
          <Button type="submit" className="w-full" disabled={estado.ocupado}>
            {estado.ocupado ? "Aguarde…" : modo === "entrar" ? "Entrar" : modo === "criar" ? "Criar conta" : "Enviar link"}
          </Button>
        </form>
        <button type="button" className="mt-4 text-xs text-suave underline" onClick={() => { setModo(modo === "recuperar" ? "entrar" : "recuperar"); setEstado({}); }}>
          {modo === "recuperar" ? "Voltar para entrar" : "Esqueci minha senha"}
        </button>
      </Card>
    </div>
  );
}
