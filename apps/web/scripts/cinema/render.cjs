// Renderiza o vídeo da página inicial: node scripts/cinema/render.cjs [--previa]
// Saída em public/cinema/: paisagem.mp4 (1920x1080), retrato.mp4 (1080x1920), cartazes .jpg e quadros-chave.
const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");

const PREVIA = process.argv.includes("--previa");
const FPS = 30, SEGUNDOS = 10, N = FPS * SEGUNDOS;
const SAIDA = path.join(__dirname, "..", "..", "public", "cinema");
const CHAVES = [0.02, 0.28, 0.55, 0.76, 1]; // um quadro por cena (fallback estático)
const FORMATOS = { paisagem: [1920, 1080], retrato: [1080, 1920] };

(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent(`<canvas id="c"></canvas><script>${fs.readFileSync(path.join(__dirname, "cena.js"), "utf8")}</script>`);
  for (const [nome, [W, H]] of Object.entries(FORMATOS)) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `cinema-${nome}-`));
    const quadros = PREVIA ? [0.02, 0.15, 0.3, 0.5, 0.62, 0.75, 0.88, 1] : Array.from({ length: N }, (_, i) => i / (N - 1));
    for (const [i, t] of quadros.entries()) {
      const url = await p.evaluate(([W, H, t]) => {
        const c = document.getElementById("c"); c.width = W; c.height = H;
        window.desenharCena(c.getContext("2d"), W, H, t);
        return c.toDataURL("image/png");
      }, [W, H, t]);
      fs.writeFileSync(path.join(tmp, `q${String(i).padStart(4, "0")}.png`), Buffer.from(url.split(",")[1], "base64"));
    }
    if (PREVIA) {
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", path.join(tmp, "q%04d.png"), "-vf", `tile=4x2,scale=${nome === "paisagem" ? 1600 : 900}:-1`, path.join(process.argv.at(-1), `previa-${nome}.jpg`)]);
      continue;
    }
    // GOP curto (quadro-chave a cada 3) para a busca por rolagem ser instantânea.
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-framerate", String(FPS), "-i", path.join(tmp, "q%04d.png"),
      "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-g", "3", "-keyint_min", "1", "-bf", "0", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart", "-an", path.join(SAIDA, `${nome}.mp4`)]);
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", path.join(tmp, "q0000.png"), "-q:v", "4", path.join(SAIDA, `cartaz-${nome}.jpg`)]);
    for (const [k, t] of CHAVES.entries()) {
      const i = Math.round(t * (N - 1));
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", path.join(tmp, `q${String(i).padStart(4, "0")}.png`), "-q:v", "5", path.join(SAIDA, `cena${k + 1}-${nome}.jpg`)]);
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(nome, (fs.statSync(path.join(SAIDA, `${nome}.mp4`)).size / 1e6).toFixed(2), "MB");
  }
  await b.close();
})();
