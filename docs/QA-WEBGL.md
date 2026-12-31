# Validação local da campanha

Os testes servem uma cópia local do projeto. Cada execução usa um perfil temporário e isolado do Chromium. O teste de transições chama a saída e grava recordes artificiais nesse perfil. Não use os dados gerados como tempos de jogadores.

## Executar

Com Node 22, Python 3 e Git, abra um terminal na raiz e rode os comandos abaixo.

```bash
node tests/check.cjs
npm install --no-save --no-package-lock playwright@1.62.1
npx playwright install chromium
python3 -m http.server 8765 --bind 127.0.0.1
```

Em outro terminal, na mesma pasta, execute os testes. Para usar outro navegador Chromium, defina CHROMIUM_PATH com o caminho do executável. GAME_TEST_URL permite mudar o endereço local e QA_DIR altera a pasta de saídas.

```bash
export CHROMIUM_PATH="$(node -p "require('playwright').chromium.executablePath()")"
node tests/stability-browser.cjs
node tests/input-browser.cjs
node tests/actors-browser.cjs
node tests/scenes-browser.cjs
node tests/audio-browser.cjs
node tests/ambience-browser.cjs
node tests/field-browser.cjs
node tests/relay-browser.cjs
node tests/objectives-browser.cjs
node tests/operation-browser.cjs
node tests/recovery-browser.cjs
node tests/routes-browser.cjs
node tests/progress-browser.cjs
node tests/player-model-browser.cjs
node tests/campaign-browser.cjs
node tests/benchmark-browser.cjs
```

No PowerShell, a definição equivalente do caminho é `$env:CHROMIUM_PATH = node -p "require('playwright').chromium.executablePath()"`. O servidor pode ser iniciado com `py -m http.server 8765 --bind 127.0.0.1`.

## Verificação da v3.4.0

O teste de operações usa um perfil temporário com toque em Chromium. Confere ajustes, disparo por arraste, recarga da página com ponto salvo, desconexão de controle, troca de arma e dano. Em cada missão, renderiza um quadro e posiciona um guarda próximo para verificar perda de vida com uma sequência aleatória controlada. Esse ensaio não mede a dificuldade de vencer a fase inteira.

O teste de rotas percorre as dez missões nas três dificuldades. Em cada percurso, salva um ponto, induz a derrota e usa o botão de retorno. Verifica posição, tempo, diretiva, conclusão, medalha e limpeza do ponto. Dano ao jogador e à escolta ficam isolados nesse teste.

## Verificação da retomada

O teste de progresso recarrega o dossiê após derrota e vitória, verifica a dificuldade selecionada, simula perfis antigos e dados inválidos e repete uma transição com o armazenamento bloqueado. A vitória nesse teste é simulada. O teste de percursos executa as interações da campanha em passos fixos, sem renderização automática entre passos, e aciona o botão de próxima fase. Ele verifica uma única montagem do cenário a cada troca e a fase registrada para a próxima sessão.

## O que os resultados provam

| Teste | Verificação | Limite |
|---|---|---|
| stability | Obstáculos, torres e danos em Runway, relógio da busca, passos, direção do áudio em Statue | A posição e a direção do jogador são controladas pelo teste |
| input | Toque em tela pequena, deslocamento parcial e total, cancelamento e zona morta | Eventos simulados e controle virtual |
| actors | Reutilização de GLB entre reinícios e laboratórios, altura, LOD temporal, descarte, sombras, limite de partículas, movimento e pausa dos fragmentos e descarte da textura do piso | Tela móvel simulada no Chromium |
| scenes | Entrada e saída de Dam, pausa da câmera e do som, retomada, cancelamento de toque, salto e resultados | Tela móvel simulada, controle virtual e saída acionada pelo teste |
| patrol-combat (via check.cjs) | Sete casos de suspeita, patrulha, movimento, cobertura, ruído, disparos e recarga | Simulação em Node com obstáculos controlados |
| relay | Percurso até o cofre e de volta nas dez fases, senha incorreta e correta, porta fechada, coleta única e persistência após recarregar | Simula teclas pelo estado do jogo e neutraliza o dano ao jogador. Mantém os colisores e a IA. Não completa a campanha principal |
| field | Modelos, recarga, pausa, cancelamento, luneta, disparos, marcas, explosões, limites e descarte | Desbloqueia a arma de precisão no perfil temporário. Usa o estado de disparo contínuo e aciona uma detonação por código |
| objectives | Nove combinações de Dam, Facility e Runway. Saída antecipada bloqueada, leitores, itens, minas, objetivos e saída | Reposiciona o jogador nos pontos e chama a destruição dos alarmes diretamente |
| routes | Percorre as dez missões nas três dificuldades pelo guia a pé. Verifica as interações, alarmes por disparo, minas, fotografias, tarefas temporizadas, escolta, cenas finais e recordes. Cada dificuldade começa com o armazenamento local limpo | Simula avanço, mira e ações pelo estado do jogo com passos de 50 ms. Neutraliza dano ao jogador e à escolta no teste. Não mede dificuldade ou FPS |
| player-model | Corpo, animações, pausa, salto e mudança de cenário | Não mede a qualidade visual de todas as sequências |
| campaign | 30 combinações. Entrada, HUD, pausa, retomada, saída, resultado, desbloqueio após recarga e retorno a Dam. Verifica agrupamento, piso, horizonte e vegetação. Ativa o terminal de Silo da posição inicial nas três dificuldades | Avança o tempo por software, solicita a saída diretamente e registra um quadro de jogo por caso. Não valida trajetos completos |
| benchmark | Cadência de quadros nas três missões iniciais, chamadas de desenho, triângulos e recursos registrados | Amostra parada no início de cada missão. Não equivale a um combate ou a um teste em telefone |

O teste de campanha bloqueia a rede externa e gera arquivos em `qa-webgl/`. O fluxo do GitHub Actions executa os testes funcionais no Chromium. O benchmark é separado para permitir uma máquina ociosa, resolução fixa e GPU identificada. Use BENCH_SOFTWARE=1 para forçar SwiftShader. BENCH_FRAMES vale 120 por padrão. O percentil 1 só é exibido a partir de 100 amostras. O contador de geometrias do Three.js não representa megabytes de memória.

## Estilos locais

A página usa Tailwind gerado a partir do HTML e JavaScript. Após editar classes, rode na raiz do projeto o comando abaixo. Evite nomes montados por concatenação que o gerador não consiga localizar.

```bash
npx tailwindcss@3.4.17 -i tools/tailwind.css -o vendor/tailwind.min.css --content './index.html,./src/*.js' --minify
```

As fontes locais são os subconjuntos latinos variáveis dos pacotes @fontsource-variable/inter e @fontsource-variable/jetbrains-mono 6.0.0. As licenças estão em vendor.

### Backup da campanha

Com o servidor local na porta 8765, execute `node tests/backup-browser.cjs`. O teste usa dois perfis temporários do Chromium, transfere um JSON, verifica o cancelamento, simula falta de espaço, rejeita arquivos inválidos e retoma a missão. Também confere a exportação das dez missões nas três dificuldades.
