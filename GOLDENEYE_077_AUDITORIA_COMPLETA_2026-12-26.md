# GoldenEye 077 — Auditoria técnica e plano de evolução

**Data:** 26/12/2026  
**Site:** https://jogoiarexx-blip.github.io/goldeneye-077/  
**Repositório:** https://github.com/jogoiarexx-blip/goldeneye-077  
**Branch verificada:** `main` — commit `ecd9e6a4fa` (14/11/2026)  
**Versão anunciada no site:** Auditoria v2.0.5  
**Escopo:** revisão da página publicada, código fonte obtido por conector GitHub, árvore de arquivos, documentação, testes e última execução pública do CI.  
**Limite essencial:** não foi possível executar um playtest interativo WebGL da URL nesta sessão, nem medir FPS, uso real de VRAM, responsividade ou completar fases manualmente. Nenhum resultado visual ou de desempenho foi inventado.

## Sumário executivo

O repositório contém implementações de **10 missões**: Dam, Facility, Runway, Surface 1, Bunker 1, Silo, Frigate, Surface 2, Bunker 2 e Statue. O GDD planeja **20 missões**, portanto a cobertura nominal da campanha é de 50%; implementação não é sinônimo de fase certificada. Há sistemas reais para tiro, mira, armamento, IA com estados, detecção de ruído, linha de visão, cover, porta, portões, tanque, dispositivos, objetivos por dificuldade, cutscenes, HUD, Q Watch, desktop, gamepad e touch. Os testes estruturais de missão e a maior parte da regressão têm cobertura automatizada.

Os gargalos principais para evoluir o projeto são: **ausência de certificação WebGL de campanha inteira; modelos GLB pesados; arquitetura incremental com muitos wrappers de protótipo dependentes da ordem de carregamento; cutscenes ainda baseadas majoritariamente em trajetórias curtas de câmera; falta de telemetria automatizada de desempenho; persistência fragmentada por flags; apenas dez missões implementadas.** A recomendação é estabilizar e polir as dez fases antes de expandir para as dez restantes.

## Método e confiabilidade das evidências

- **Confirmado em código/repositório:** arquivo, valor, chamada ou recurso efetivamente presente no projeto. Não significa comportamento final verificado em navegador.
- **Confirmado pelo CI público:** última execução consultada da tarefa de verificação e deployment com conclusão `success`, em 14/11/2026, a partir do commit atual. Isso comprova a execução relatada, não um playtest visual completo.
- **Risco técnico:** comportamento plausível pelo desenho do código, ainda não reproduzido.
- **Melhoria proposta:** recomendação de evolução e respectivos critérios de aceite, não defeito já demonstrado.

Referências principais:
- `index.html`: https://github.com/jogoiarexx-blip/goldeneye-077/blob/main/index.html
- `src/game.js`: https://github.com/jogoiarexx-blip/goldeneye-077/blob/main/src/game.js
- `src/world.js`: https://github.com/jogoiarexx-blip/goldeneye-077/blob/main/src/world.js
- `src/guards.js`: https://github.com/jogoiarexx-blip/goldeneye-077/blob/main/src/guards.js
- `src/npc-models-v3-2.js`: https://github.com/jogoiarexx-blip/goldeneye-077/blob/main/src/npc-models-v3-2.js
- `tests/check.cjs`: https://github.com/jogoiarexx-blip/goldeneye-077/blob/main/tests/check.cjs
- `.github/workflows/check.yml`: https://github.com/jogoiarexx-blip/goldeneye-077/blob/main/.github/workflows/check.yml
- último workflow consultado: https://github.com/jogoiarexx-blip/goldeneye-077/actions/runs/43651643460
- GDD: https://github.com/jogoiarexx-blip/goldeneye-077/blob/main/GOLDENEYE_007_REMASTER_GDD_COMPLETO_v1_0.md

## Inventário do que já existe

| Sistema | Evidência | Avaliação |
| --- | --- | --- |
| Campanha | 10 missões com módulos específicos | Base funcional em código; falta certificação end-to-end |
| Dificuldade | Agent, Secret Agent, 00 Agent; listas de objetivos | Preservar; testar diferenças reais por fase |
| Combate | PP7, KF7, rifle, mina, recarga, headshot, tanque e torres | Base boa; investir em feedback, precisão e equilíbrio |
| IA | Patrulha, suspeita, alerta, linha de visão, ruído e cobertura | Bom início; verificar pathfinding, spawn e desempenho |
| Cutscenes | Intro/outro, skip por pressão, bungee Dam, decolagem Runway, cenas especiais Statue | Preservar gatilhos; enriquecer encenação, personagens e áudio |
| Menu | Dossiê, objetivos, briefing, seleção, Q Watch e resultados | Boa base; testar navegação e consistência de estados |
| Controles | Teclado/mouse, gamepad e touch | Implementados no código; QA real obrigatório |
| Gráficos | Three.js local, procedural, GLB e sombras | Estilização parcialmente modernizada; peso dos modelos e culling exigem revisão |
| Áudio | Síntese Web Audio procedural, trilha dinâmica e efeitos | Funcional em código; melhorar variedade, mixagem e identidade sonora original sem reutilização não autorizada |
| Progresso | Best times e flags de desbloqueio em localStorage | Persistência básica; falta esquema unificado/versionado |
| Desempenho | Pixel ratio adaptável, limite em menus, algumas instâncias | Boas medidas; falta medição por missão/dispositivo |
| QA | CI com testes de sintaxe, dados, cenários, rotas e simulações | Cobertura significativa; falta E2E visual e performance budget |

## Achados por criticidade

### P0 — Antes de expandir a campanha

**GE-001: Falta de certificação real WebGL e playtest das dez missões.**  
*Evidência:* README documenta expressamente que os testes simulados não substituem testes reais de percurso e estética. `tests/player-model-browser.cjs` é um ensaio Playwright separado; não consta entre os `require()` de `tests/check.cjs`. O CI `check.yml` roda `node tests/check.cjs`, que por sua vez executa várias suítes estruturais.  
*Risco:* travamento de objetivos, câmeras, clipping, animações, áudio e controles podem escapar dos mocks.  
*Ação:* testes browser E2E com Chromium WebGL/software e screenshots por fase, mais rodada manual em PC e celulares reais. Registrar falhas com fase/dificuldade/ação reproduzível.

**GE-002: Modelo de pesquisadora excepcionalmente grande.**  
*Evidência:* `assets/models/Medica_Otimizada_Walk_Menos25MB.glb` ocupa 23.565.468 bytes (23,6 MB decimais). `src/npc-models-v3-2.js` declara esse modelo para NPCs específicos. Os seis GLBs listados totalizam cerca de 41,1 MB brutos; não significa download simultâneo.  
*Risco:* tempo de carga, parse GLTF, picos de memória, queda de FPS e uso de dados móveis, sobretudo em Facility/Silo.  
*Ação:* otimizar com glTF-Transform/meshopt e texturas KTX2/BasisU; preservar ossos e animações e comparar screenshots, altura, blendshape e tempo de carregamento. Alvo inicial: reduzir em >=60% o modelo de 23,6 MB sem perda perceptível, sujeito a validação.

### P1 — Estabilização e qualidade

**GE-003: Acoplamento e monkey-patching em série.**  
*Evidência:* `index.html` inclui 26 arquivos `src/*.js` defer; módulos de fases substituem sucessivamente métodos de `GoldenEyeDamGame.prototype` e `DamLevelBuilder.prototype` (`startMission`, `update`, `selectMission`, `completeMissionSuccess`, etc.). `src/game.js` tem aproximadamente 1.695 linhas e `src/world.js` cerca de 1.872 linhas.  
*Risco:* regressões ocultas por ordem de importação, estados duplicados e difícil depuração.  
*Ação:* registrar fases por interface (`createLevel`, `getObjectives`, `interact`, `update`, `dispose`, `intro`, `outro`) e migrar gradualmente para um `MissionManager` e eventos. NÃO reescrever tudo de uma vez. Manter adaptadores de compatibilidade para os dez mapas.

**GE-004: Cutscenes presentes, mas o sistema base ainda é curto e genérico.**  
*Evidência:* `src/game.js` usa transições de câmera de cerca de 4,2 s na intro e 4 s no outro, com tratamento específico para Dam/Facility/Runway; módulos como `dam-rework-v2-0-1.js`, `tactics-v1-3.js` e `statue-v2-0.js` acrescentam sequências específicas.  
*Ação:* preservar as cenas, gatilhos e sincronismo atuais; criar timelines por missão com planos de câmera, ações de personagens, partículas, legendas, som e skip seguro. Checar que pular animação não salta objetivos ou reinicia fases indevidamente.

**GE-005: Métricas de performance insuficientes.**  
*Evidência:* `src/game.js` adapta pixel ratio de 0,85–1,5 em janelas de 3 s e limita menus a ~30 FPS; não há resultados de benchmark real nas fontes examinadas.  
*Ação:* coletar FPS p50/p1, frame time, `renderer.info.render.calls`, triângulos, geometrias, texturas, heap usado, pico de GLB e tempo de carregamento por fase/dispositivo. Estabelecer gráficos baixa/média/alta e limite de sombra/resolução independente.

**GE-006: Modelos com culling desativado.**  
*Evidência:* `src/npc-models-v3-2.js` e `src/player-model.js` usam `frustumCulled=false` em modelos animados.  
*Risco:* trabalho de CPU/GPU com NPC fora de câmera.  
*Ação:* corrigir bounding volumes de modelos animados e reativar culling quando seguro; fazer teste de animações/cenas e assegurar que personagens não desapareçam por erro de bounds.

**GE-007: Reinicializações de mapa potencialmente custosas.**  
*Evidência:* `src/game.js` constrói fase para menu/seleção/início; o carregador de NPCs chama `GLTFLoader().load()` durante `WORLD.build()`. Há proteções contra callbacks atrasados e limpeza, mas isso não comprova que parse e alocação estejam baratos em alternâncias rápidas.  
*Ação:* cache de templates GLTF e preparação assíncrona da próxima fase, cancelamento/geração de sessão, unloading de recursos com referências. Teste alternando 30 vezes entre Dam/Facility/Silo/Statue e comparando memória.

**GE-008: Progresso espalhado em chaves por fase.**  
*Evidência:* `ge007_surface1_unlocked`, `ge007_bunker1_unlocked` etc. em módulos individuais; os tempos salvos usam `ge007_{missao}_best_{dificuldade}`.  
*Risco:* consistência/migração ao adicionar fases, alteração de IDs, salvamento parcial e reset.  
*Ação:* `SaveGame v2` central com migração das chaves existentes, fases concluídas por dificuldade, melhores tempos, configurações, opção de exportar/importar e reset explícito.

**GE-009: Controles precisam de teste de ponta a ponta em dispositivo real.**  
*Evidência:* há módulos `mobile-controls-v2-4.js`, gamepad e pointer lock, inclusive tratamento de blur. O código não prova qualidade tátil/ergonômica.  
*Ação:* validar desktop Windows/Chrome/Firefox, Android Chrome, iOS Safari e controles Xbox/PS; testar pausa, retomar, tiro segurado, troca, agachar, inventário, orientação e toque simultâneo.

**GE-010: Áudio ainda é majoritariamente sintetizado.**  
*Evidência:* `src/audio.js` usa Web Audio e um sequenciador com `setInterval(...,280)` para variações stealth/combat.  
*Ação:* camada de eventos de áudio com mixagem, níveis, alertas espaciais, passos por superfície, reverberação por sala, feedback em cutscenes e transições; usar composição própria/licenciada.

**GE-011: Dependências de apresentação e documentação desatualizada.**  
*Evidência:* `index.html` usa CDN `cdn.tailwindcss.com` e Google Fonts, embora Three.js e GLTFLoader sejam arquivos locais. O README contém notas históricas como “próxima fase ainda não implementada” em seções antigas, apesar de ela estar no repositório, e afirma no rodapé que mobile fica fora da versão apesar do módulo touch presente.  
*Ação:* build CSS estático, fontes fallback/fontes licenciadas próprias, README com quadro único de estado por fase e changelog histórico separado.

**GE-012: Estado de versão inconsistente em um indicador interno.**  
*Evidência:* a página anuncia auditoria v2.0.5, enquanto `window.GoldenEyeAudit.version` em `src/global-audit-v2-0-5.js` apresenta `'2.0.6'`.  
*Ação:* gerar uma constante/version manifest único para app, auditoria e build. Não é bug de jogabilidade comprovado.

## Auditoria das missões e regressões que devem ser certificadas

| Missão | Cenário/objetivos importantes | Testes de aceitação obrigatórios |
| --- | --- | --- |
| Dam | Modem, backup, alarmes, passarela e bungee | Completar 3 dificuldades, sem atravessar parapeitos; salto encenado e skip seguro |
| Facility | Portões, decodificador da Dra., cientistas, tanques, 006 e saída | Todos os caminhos sem preso/invisível, objetivos e morte de cientistas consistentes |
| Runway | Checkpoint, pickups, tanque, defesa da pista, avião | Portão sem atalhos; tanque sem clipping; avião decola e cutscene chega aos resultados |
| Surface 1 | Neve, antena, chave, planos, ventilação | Objetivos sequenciais; cofre não abre sem chave; saída correta |
| Bunker 1 | CCTV, chave GoldenEye, boot, download, foto, saída | Sem acesso antecipado, temporizador da tarefa congela na pausa |
| Silo | Combustível, fotografia, telemetria, cientistas, elevador, tempo | Cronômetro só após terminal; falha e evacuação corretas por dificuldade |
| Frigate | Reféns, bombas, helicóptero rastreado, saída | Refém não desaparece erroneamente; desarme cancela ao afastar; rastreador no alvo certo |
| Surface 2 | CCTV, ligação, helicóptero, portão e bunker | Sem atalhos, nevasca não prejudica demais FPS, fuga corretamente bloqueada por objetivo |
| Bunker 2 | Natalya, fitas, registros, câmeras, fuga conjunta | IA não fica presa nos portões; Natalya não teleporta/atravessa parede; pausa congela tudo |
| Statue | Valentin, Janus, helicóptero, Natalya, gravador e extração | Eventos e cenas na ordem correta; evitar soft-lock; extração habilitada somente após tarefas |

**Para TODAS as fases:** testar 3 dificuldades, reset, retornar menu, repetir missão, mortes, falta de munição, skip de intro/outro, interação simultânea, perda de foco, queda de FPS, modelos carregando tardiamente, Gamepad e mobile. Registrar vídeo e screenshot em checkpoints conhecidos.

## Proposta de melhoria das cutscenes, sem descartar as originais

1. **Congelar os IDs de evento e gatilhos** das cenas atuais para manter o fluxo de objetivos e salvamento.
2. **Criar timelines declarativas** por missão: `id`, `duration`, `cameraTracks`, `actorTracks`, `audioCues`, `subtitles`, `trigger`, `skipPolicy`, `onComplete`.
3. **Dam:** preservar caminhada/salto de bungee; adicionar câmera mostrando arnês, corda e reação de 007 sem alterar física de gameplay.
4. **Facility:** mostrar porta, laboratório, científicos, contato com Dra. e encontro com 006 com ações/poses em vez de câmera genérica.
5. **Runway:** manter decolagem e efeitos existentes; melhorar câmera externa, aceleração do avião, trem de pouso e mixagem do motor.
6. **Bunker 2/Statue:** preservar eventos com Natalya/Valentin/Janus e adicionar cortes/contexto com sincronização de objetivos.
7. **Skip determinístico:** só `onComplete` uma vez; fazer rollback de objetos visuais temporários e manter objetivos corretos.
8. **Regressão:** comparar 3 cenários por fase — assistir integral, pular imediatamente, pausar no meio e retomar.

## Roadmap em versões

### v2.1 — Estabilidade e certificação (primeiro lançamento)
- Integrar Playwright em CI com navegador WebGL e evidências screenshots, ao menos Dam/Facility/Runway em cada dificuldade; expandir a 10 fases em etapas.
- Telemetria de FPS/memória/draw calls; benchmark automático e manual.
- Corrigir soft-locks, colisor estranho, IA travada, pointer lock e save, conforme relatórios reproduzidos.
- Preservar 100% dos eventos de cutscenes atuais.

### v2.2 — Assets e desempenho
- Otimizar o GLB de 23,6 MB e, depois, os GLBs de 5,6/5,0/4,9 MB.
- Cache de templates por tipo e instrumentação de carregamento.
- LOD/culling seguro para NPCs, limites de sombras e partículas por tier.
- Teste comparativo antes/depois em duas classes de PC e dois celulares.

### v2.3 — Jogabilidade, IA e cutscenes
- MissionManager incremental, sem reescrever as dez fases de uma só vez.
- Animações melhores de patrulha, detecção, recarga, tiro, dano e conversas; sem tirar os comportamentos que já funcionam.
- Cinemática por timelines, legendas e áudio sincronizado; fases atuais primeiro.
- Centralização de saves com migração retrocompatível.

### v2.4 — Polimento de campanha existente
- Certificar 10/10 fases em Agent, Secret Agent e 00 Agent.
- Corrigir inconsistências de HUD, objetivos, áudio, escala, iluminações, sombras e colisões.
- Consolidar README/versões/build e otimizar release estático.

### v3.0+ — Expansão de campanha
- Implementar as missões 11–20 previstas pelo GDD, uma de cada vez, reutilizando serviços estáveis.
- Exigir para cada missão: builder, objetivos 3 dificuldades, cena entrada/saída, assets otimizados, QA navegacional, E2E e orçamento de performance.

## Critérios de aprovação do projeto

- **Campanha:** 10/10 fases existentes concluídas, nas 3 dificuldades (30 percursos), sem objetivo inacessível, soft-lock ou salto incorreto de fase.
- **Cutscenes:** todas as cenas existentes presentes; fluxo inteiro, skip, pausa, reinício e troca de cena sem erro.
- **Desempenho:** apresentar medições reais p50/p1 e draw calls por dispositivo e fase, em vez de declarar FPS sem evidência. Metas iniciais de projeto (a validar): PC mediano 60 FPS p50 e >=45 FPS p1; smartphone intermediário >=30 FPS p50, sem aquecimento/crash. Medir configurações separadas.
- **Tempo de carga:** medir first input/interatividade e cada GLB; reduzir significativamente em conexão móvel.
- **Memória:** alternar 30 vezes entre mapas e demonstrar retorno a baseline sem crescimento persistente de GPU/heap.
- **Controles:** 100% dos comandos principais testados com mouse/teclado, gamepad e touch, e navegação acessível no menu.
- **CI:** testes estruturais existentes continuam verdes; E2E navegador se torna job adicional com screenshots e logs ao falhar.
- **Registro de evidências:** relatório antes/depois, commit, testes executados, capturas de tela, métricas, problemas residuais.

## Conclusão

GoldenEye 077 tem estrutura de jogo real, dez níveis e uma bateria não trivial de regressões estruturais; vale preservar a base. O melhor retorno agora virá de **certificação real das dez fases, redução dos modelos pesados e organização do ciclo de vida/missões**. Só então a expansão de gráficos e a segunda metade da campanha devem ganhar velocidade. As cenas cinematográficas já implementadas devem ser **mantidas e melhoradas**, não substituídas ou removidas.

**O que NÃO foi feito nesta auditoria:** nenhum arquivo do repositório foi alterado ou publicado; nenhum vídeo de playtest foi produzido; nenhum número de FPS foi medido; não há alegação de ter zerado as fases.
