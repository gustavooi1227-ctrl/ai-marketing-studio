import { useState } from "react";
import { useNavigate } from "react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Campo, Input } from "@/components/ui/campo";
import { supabase } from "@/lib/nuvem";

export default function RedefinirSenha() {
  const nav = useNavigate();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <Card>
        <h1 className="mb-6 text-lg font-medium">Nova senha</h1>
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault(); setErro("");
          const { error } = await (await supabase()).auth.updateUser({ password: senha });
          if (error) setErro(error.message); else nav("/app/conta");
        }}>
          <Campo rotulo="Nova senha (mínimo 8 caracteres)">{(id) => <Input id={id} type="password" minLength={8} required autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />}</Campo>
          {erro && <p role="alert" className="text-sm text-red-400">{erro}</p>}
          <Button type="submit" className="w-full">Salvar senha</Button>
        </form>
      </Card>
    </div>
  );
}
