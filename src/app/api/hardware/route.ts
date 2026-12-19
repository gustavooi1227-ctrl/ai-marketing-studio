import { detectarHardware } from "@/lib/hardware/detectar";
import { diagnosticar } from "@/lib/hardware/recomendar";
import { tarefaAtual } from "@/lib/hardware/tarefa";

// Somente leitura: detecta e recomenda. Nada é instalado ou alterado aqui.
export async function GET() {
  const hardware = await detectarHardware();
  return Response.json({ hardware, diagnostico: diagnosticar(hardware), tarefa: tarefaAtual() });
}
