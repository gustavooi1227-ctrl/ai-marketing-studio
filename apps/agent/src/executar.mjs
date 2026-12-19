// Executa um processo com tempo limite, prioridade baixa e cancelamento.
import { spawn } from "node:child_process";
import os from "node:os";

export function rodar(bin, args, { timeoutMs = 300_000, sinal } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
    try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* sem permissão: segue normal */ }
    let erro = "";
    p.stderr.on("data", (d) => { erro = (erro + d).slice(-4000); });
    const parar = () => p.kill("SIGTERM");
    const t = setTimeout(() => { parar(); reject(new Error(`tempo limite de ${timeoutMs / 1000}s excedido`)); }, timeoutMs);
    sinal?.addEventListener("abort", () => { parar(); reject(new Error("cancelado")); }, { once: true });
    p.on("error", (e) => { clearTimeout(t); reject(e.code === "ENOENT" ? new Error(`${bin} não encontrado no PATH`) : e); });
    p.on("close", (code) => { clearTimeout(t); code === 0 ? resolve() : reject(new Error(erro.trim() || `${bin} saiu com código ${code}`)); });
  });
}
