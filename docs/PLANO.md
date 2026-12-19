# Plano de evolução — AI Marketing Studio

Regra geral: nada do que funciona hoje é removido; cada fase termina com build verde, testes e commit.

| Fase | Entrega | Depende de |
|---|---|---|
| 1. Auditoria | `docs/AUDITORIA.md` | — ✅ |
| 2. Fundação | Catálogo de modelos ao vivo; confirmação de custo; limites diário/mensal; histórico de gastos; renomear para AI Marketing Studio; testes automatizados | — (em andamento) |
| 2b. Fundação na nuvem | Autenticação, banco Postgres (Neon via Vercel Marketplace), Vercel Blob para mídia, isolamento por usuário, migração do localStorage | **decisão do usuário** (cria recursos na conta Vercel) |
| 3. Biblioteca | Estilos em dados (JSON), sem mexer no código: objetivo, câmera, movimentos, luz, ritmo, narração, prompt-base; categorias A–J obrigatórias + restantes até 250+, sem duplicatas | — |
| 4. Produtos e personagens | Várias fotos/vídeos, marca, cores, desconto, diferenciais; análise visual por IA (sem inventar dados: pergunta o que faltar); personagens com idioma, sotaque, gestos, expressões | 2b + créditos |
| 5. Roteiros | Roteiro editável; cenas com câmera/efeitos/narração; durações 10/15/30/45/60/personalizada; storyboard com imagens | créditos |
| 6. Modelos de IA | Página Modelos de IA a partir do catálogo oficial; seleção inteligente (qualidade, custo, velocidade, consistência, fidelidade, áudio); alternativas quando indisponível | — (parte na fase 2) |
| 7. Geração | Fila assíncrona com retomada (Vercel Workflow/Queues), modos texto/imagem/referência/produto+personagem, multi-cenas | 2b + créditos |
| 8. Editor | Linha do tempo, cortes, legendas, música licenciada, narração TTS, logotipo, capas, exportação 9:16/4:5/1:1/16:9 | 7 |
| 9. Campanhas | Um produto → várias versões (cinematográfico, UGC, demo, oferta...) | 5, 7 |
| 10. Inspiração e Admin | Pesquisa de tendências com fonte/data/classificação (sem copiar anúncios); painel admin de estilos, modelos, preços, limites | 2b |

Observações honestas:
- **Música e efeitos licenciados** e **sincronização labial** dependem de provedores específicos; serão avaliados na fase 8 e só entram com licença clara.
- **Inspiração de marketing**: Meta Ads Library e TikTok Creative Center têm termos de uso próprios; usaremos apenas APIs/consultas permitidas e guardaremos só análise + link da fonte, nunca o vídeo.
- Nenhuma geração paga acontece sem confirmação explícita na tela.
