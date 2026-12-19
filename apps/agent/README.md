# Agente local

Roda no seu PC e monta os vídeos com FFmpeg. Ele só faz conexões de saída para a API, nenhuma porta fica aberta. Executa apenas tarefas confirmadas e pagas com créditos, uma por vez, com prioridade baixa.

Requisitos: Node 20+ e FFmpeg no PATH (Windows: `winget install Gyan.FFmpeg`).

```powershell
$env:AGENTE_API_URL="https://<sua-api>.workers.dev"
$env:AGENTE_TOKEN="<o mesmo AGENTE_TOKEN configurado no Worker>"
npm start
```

Opcional: `AGENTE_FONTE` (caminho de um .ttf), `AGENTE_THREADS` (padrão 2) e `AGENTE_INTERVALO_MS` (padrão 10000).

A montagem é audiovisual: cartões com o texto e a fala de cada cena. Não é vídeo gerado por IA.
