# GoldenEye 007 Remastered — protótipo não oficial

Protótipo de FPS de espionagem para navegador. Contém **dez missões**: Dam, Facility, Runway, Surface 1, Bunker 1, Silo, Frigate, Surface 2, Bunker 2 e Statue, com desbloqueio sequencial das missões novas. O GDD completo de 20 fases está em `docs/` como referência; as demais missões ainda não foram implementadas.

## Jogar pelo GitHub Pages

**Site:** https://jogoiarexx-blip.github.io/goldeneye-077/

O repositório está configurado para publicar automaticamente da branch `main`, pasta `/(root)`, pelo processo nativo **pages build and deployment** do GitHub. O `index.html` está na raiz; os arquivos de jogo ficam em `src/`. A pasta `docs/` contém o GDD.

Se houver erro 404, consulte **Settings → Pages** e confirme **Source: Deploy from a branch**, **Branch: main**, **Folder: /(root)**. Veja o status em **Actions → pages build and deployment**. A página `404.html` oferece uma rota de volta para o jogo quando um endereço interno antigo é acessado.

A página carrega Three.js, os estilos e as fontes do próprio site. Para testar localmente, sirva a raiz do repositório por HTTP.

## v3.6.0 · Backup da campanha

No dossiê, abra **Backup → Baixar backup** e guarde o arquivo JSON. No outro navegador, selecione **Backup → Abrir arquivo**, confira o resumo e escolha **Combinar progresso**. A página recarrega quando há alterações. Use arquivos de confiança de até 8 MB.

A importação mantém o melhor tempo de cada dificuldade e reúne medalhas, sinais e desbloqueios. Um ponto local válido tem prioridade sobre o mesmo espaço no arquivo. A seleção de missão local também tem prioridade. As configurações permanecem no aparelho. Se houver pontos temporários por falta de espaço, baixe o backup antes de recarregar a página.

## v3.5.0 · Recuperação de pontos

Cada missão e dificuldade tem três espaços no navegador. **Manual** é atualizado por **Salvar ponto** na pausa. **Automático** acompanha o avanço de objetivos e portas. **Reserva** guarda o automático válido anterior. Uma vitória libera os três espaços daquela combinação. Recordes, medalhas e desbloqueios continuam separados.

Quando houver vários pontos válidos, escolha pelo tempo da missão, vida e objetivos no dossiê, na pausa ou após uma derrota. O ponto mais recente aparece primeiro. Os pontos da versão 3.4 continuam disponíveis. Se uma gravação estiver ilegível, são oferecidas as opções válidas. Se a restauração falhar durante a montagem do mapa, o jogo tenta outra opção sem apagar os dados.

O aviso **apenas nesta sessão** indica que o navegador não conseguiu gravar a atualização em disco. Nesse caso, o novo ponto dura até recarregar ou fechar a página. Limpar os dados do site remove os pontos locais.

## v3.4.0 · Campanha e controles

### Continuar uma missão

Escolha a missão e a dificuldade no dossiê. **Retomar** mostra o tempo do último ponto salvo. **Iniciar operação** começa uma tentativa do início. A pausa também oferece **Salvar ponto** e **Retomar**. Ao perder, você pode tentar novamente a partir do ponto salvo. Uma vitória limpa o ponto daquela missão e dificuldade.

O salvamento automático ocorre após avanços em objetivos, interações e portões. Durante a recarga, diálogos, downloads, desarme, condução do tanque ou com minas ativas, o jogo espera uma situação válida. Nos 12 segundos finais de Silo, o ponto anterior fica preservado. Os dados ficam neste navegador. Com armazenamento indisponível, o ponto vale apenas nesta sessão. A retomada reconstrói a missão e restaura o progresso, inclusive danos, munição, portas, baixas, escolta e tempo. Animações, partículas e sons em andamento recomeçam.

### Ajustes

- Mova o dedo sobre **Atirar** para corrigir a mira sem soltar o disparo. A assistência opcional corrige levemente tiros próximos a um guarda visível. Use o modo canhoto para inverter os grupos. Ajuste tamanho, opacidade e posição em **Pausa → Ajustes**.
- Mouse, toque e controle têm sensibilidades independentes. No controle, use cima e baixo para navegar, esquerda e direita para mudar valores e o botão de confirmação para alternar opções.
- A qualidade automática regula a resolução. Baixa limita a resolução interna, corta sombras dinâmicas e reduz efeitos. Média usa no máximo um pixel por pixel CSS. Alta permite até 1,5. O monitor mostra FPS, texturas e geometrias e, quando disponível, uma estimativa da memória JavaScript.
- O rádio usa ruídos e mensagens legendadas. Passos indicam direção, portas fazem som e a respiração aumenta com pouca vida. Efeitos hápticos dependem do navegador.

### Medalhas e combate

Conclua uma missão para ganhar sua medalha, vença sem alarmes para **Fantasma** e termine na dificuldade 00 Agent para **Elite**. Três missões diferentes com medalha liberam o tema dourado nos ajustes. O progresso anterior de desbloqueios e tempos permanece disponível, e as medalhas contam a partir desta versão.

A KF7 perde precisão em rajadas longas. Agachar e mirar reduzem a dispersão. Guardas usam coberturas e tentam flanquear em Secret Agent e 00 Agent. Em Agent, há uma janela maior para reagir. Em Bunker 2, a escolta acelera ao ficar para trás. Luminárias de teto compatíveis podem ser quebradas.

## v2.6.3 · Som ambiente

As dez missões usam perfis de ambiente estéreo. A represa simula água corrente, as áreas de neve usam rajadas de vento e os interiores combinam ventilação e vibração mecânica. As camadas compartilham um único buffer de ruído de 500 KiB, gerado localmente. Durante o combate, o volume ambiente diminui e volta aos poucos quando o alerta termina.

Em **Pausa → Ajustes → Ambiente**, regule o volume de 0 a 100%. O valor inicial é 60%. O navegador guarda a preferência independentemente dos efeitos e da música.

## v2.6.2 · Áudio de combate

Na pausa, abra **Ajustes** para regular efeitos sonoros e música separadamente. Os controles começam em 90% e 65% e o navegador salva os valores quando possível. O botão de som geral preserva essa combinação.

Os disparos dos guardas e torres acompanham a direção da câmera e a distância. A PP7, a KF7, o rifle de precisão e o canhão usam sons distintos. Os passos variam entre neve, piso metálico e chão comum, ficam mais suaves ao agachar e dependem do deslocamento após a colisão. Todos os efeitos usam Web Audio localmente.

## v2.6.1 · Retomada da campanha antes dos pontos de retorno

Ao iniciar uma missão, o jogo guarda a fase e a dificuldade no navegador. Se você fechar a página ou perder, o dossiê volta à mesma missão para uma nova tentativa desde o início. Depois de uma vitória, ele seleciona a próxima missão. Ao terminar Statue, ela continua selecionada para repetir. Consultar outro dossiê não altera a retomada.

As três primeiras missões ficam disponíveis desde o início. Cada uma das sete seguintes aceita a liberação já gravada ou um recorde válido da missão anterior em qualquer dificuldade. Os tempos em segundos e os antigos no formato MM:SS continuam funcionando. Se o navegador bloquear o armazenamento local, as liberações duram até fechar ou recarregar a página.

## v2.6 · Guia de rotas nas dez missões

A seta indica a próxima curva a pé e estima a distância restante até o objetivo. O guia considera obstáculos e portões fechados. Ele aponta para leitores, chaves, registros e o terminal de emergência quando necessários. **H** oculta ou exibe o guia. Ao dirigir o tanque, a indicação é direta e a distância aproximada aparece com **≈**.

Em Bunker 2, a escolta agora se aproxima do elevador mesmo se você parar na borda. A ação de saída tem prioridade sobre a ordem de aguardar quando os dois estão na área de extração. Se você deixou Natalya em cobertura, o guia indica onde chamá-la antes de sair.

No celular, o painel de munição ocupa menos espaço e os avisos de interação usam **USAR**. A validação das rotas em Chromium cobre as três dificuldades e está descrita em [QA WebGL](docs/QA-WEBGL.md).

## v2.5 · Rede de retransmissores e combate

Cada missão ganhou um setor opcional ligado ao início do mapa. Vire-se e procure a passagem **REDE**. O dossiê e o relógio mostram a sequência dos painéis. Ative cada letra na ordem com **E**, **Usar** ou **X** no controle. Se uma letra se repetir, acione o painel de novo. Uma letra errada reinicia apenas a sequência. Quando o cofre abrir, recolha o núcleo e volte pela mesma passagem.

| Missão | Setor | Profundidade |
|---|---|---:|
| Dam | Casa de bombas | 22 m |
| Facility | Arquivo criogênico | 26 m |
| Runway | Hangar de balizas | 28 m |
| Surface 1 | Abrigo polar | 25 m |
| Bunker 1 | Central de escuta | 27 m |
| Silo | Oficina de válvulas | 24 m |
| Frigate | Oficina de popa | 23 m |
| Surface 2 | Estação de degelo | 30 m |
| Bunker 2 | Arquivo de custódia | 28 m |
| Statue | Galeria subterrânea | 32 m |

O núcleo dá 14 balas de pistola e até 25 pontos de colete por tentativa. Os dez arquivos ficam registrados no navegador. Se o armazenamento estiver bloqueado, o registro vale durante a sessão. Os núcleos são opcionais para o desbloqueio da campanha.

Cada abertura começa com uma interceptação de 3,65 segundos em dois planos, seguida da cena anterior. Use **P** para pausar ou segure **Espaço** para pular a abertura inteira. Os controles por toque e controle continuam disponíveis.

As três armas têm modelos e peças móveis próprios. Segure o botão esquerdo com a carabina para disparar continuamente. Use o botão direito com o rifle de precisão desbloqueado para ver a luneta. A barra sob a mira acompanha a recarga com **R**. Trocar de arma cancela a recarga sem consumir a reserva.

As marcas de impacto ficam nas superfícies fixas com colisão. Portões móveis recebem faíscas. O jogo limita o número de marcas a 32 em dispositivos móveis e 80 nos demais. Minas, barris, canhão e alvos pesados usam uma nuvem de fogo, fumaça e fragmentos com até três explosões simultâneas no perfil móvel ou sete no padrão.

A resolução interna pode diminuir em cenas lentas até o fator 0,72 em telas de toque ou 0,75 no desktop. Ela volta a subir quando há folga. A interface mantém a resolução do navegador. A pausa deixa de redesenhar o mundo após o primeiro quadro, salvo quando a tela é redimensionada.

## v2.4 · Cenários e animações

Os seis exteriores têm panoramas gerados localmente. Surface 1 e 2 usam horários diferentes, com pinheiros e neve suavizada. Em Statue, a lua e a linha de árvores ajudam a distinguir o parque do céu. Em Dam e nas duas missões Surface, a câmera de sombras cobre uma área maior do trajeto.

As dez missões ganharam detalhes de piso. As áreas internas receberam iluminação e acabamentos revisados. O duto da Facility usa metal fosco. O terminal de emergência do Silo fica à esquerda da entrada e pode ser acionado com **E** a partir do ponto inicial. O cronômetro continua dependendo da interação.

A marcha dos modelos de guarda importados acompanha a distância percorrida. Nos outros guardas, a cabeça antecipa a curva e o corpo acompanha a passada. Os impactos lançam pequenos fragmentos com limite de 16 em telas móveis com toque e 40 nos demais dispositivos. A pausa congela esses efeitos.

Paredes e peças fixas com o mesmo material e configuração de sombra são agrupadas por trechos de 64 m. As colisões continuam independentes das malhas. Veja as [verificações de cena e campanha](docs/QA-WEBGL.md).

## v2.3 · Patrulhas, combate e controle das cenas

Os guardas param para observar o setor ao chegar a um ponto da patrulha. A suspeita diminui quando perdem o jogador de vista. Cada guarda investiga apenas sons dentro do seu alcance e escolhe o abrigo com base na última posição conhecida. Se o caminho até a cobertura ficar bloqueado, ele abandona a manobra.

Um acerto interrompe a mira do guarda. Depois de quatro disparos, ele baixa a arma para recarregar durante 1,45 s. O clarão e o recuo acompanham os disparos.

Nas cenas de entrada e saída das missões, use **P**, **Start** ou o botão **Pausar** para congelar a imagem e o áudio. Use o mesmo comando para retomar. Para pular, segure **Espaço**, **A** ou o botão de pular por meio segundo. A barra sob a legenda indica o progresso da cena. A pausa não se aplica aos diálogos durante a partida.

Os [testes de navegador](docs/QA-WEBGL.md) cobrem as 30 combinações de missão e dificuldade nas transições e nove combinações nos objetivos de Dam, Facility e Runway. São verificações assistidas, com saídas acionadas por código ou reposicionamento do jogador.

## v2.2 · Desempenho e estabilidade

Esta versão incorpora a etapa 2.1, com correções no áudio de Statue, nas defesas de Runway, no tempo de busca, no controle analógico, no dossiê e no descarte de recursos. As sequências cinematográficas e regras de progressão foram mantidas.

| Modelo | Antes em bytes | v2.2 em bytes |
|---|---:|---:|
| Jogador | 4.991.548 | 1.888.040 |
| Médica | 5.578.072 | 2.619.128 |
| Cientista | 4.887.688 | 2.288.636 |
| Pesquisadora | 23.565.468 | 2.520.744 |
| **Total** | **39.022.776** | **9.316.548** |

O total é a soma dos quatro GLBs. A quantidade transferida depende da missão e do cache. O preparo reduziu as texturas para 1.024 px em cor e normais e 512 px em metal e rugosidade. A conversão mantém os dados de malha, UV, esqueletos e animações. Para reproduzir a partir dos originais do commit 0779882, use Python com Pillow e duas pastas distintas em `python tools/optimize-actors.py ORIGINAIS DESTINO`.

O jogo reutiliza os modelos de laboratório e descarta o cache ao sair de Facility e Silo. Atores distantes atualizam a pose com menor frequência. Os pesos dos movimentos dos guardas são calculados uma vez por modelo. O desenho das malhas fora do campo de visão é evitado sem desligar a IA. A iluminação de Runway cobre a pista. As sombras usam um limite de frequência durante o jogo, com atualização a cada quadro nas cenas cinematográficas.

Consulte [os testes em navegador](docs/QA-WEBGL.md) para reproduzir os cenários e distinguir transições automáticas de percursos completos.

## Médica e cientistas — integração dos modelos enviados

- A **Dra.** substitui o contato `dr_doak` no laboratório leste da **Facility (fase 2)**, em X=12,2 / Z=-18. Entrega o decodificador e as três minas pela interação existente; objetivos, dificuldades, portas e salvamento mantêm os mesmos IDs.
- Cada laboratório recebe dois cientistas e uma pesquisadora. Reféns, Natalya e 006 conservam seus modelos e regras.
- `dra.glb`: 10.320 triângulos, 66 ossos, 2.619.128 bytes. Refeito a partir do arquivo original com rig (39.908.684 bytes); substitui a versão estática anterior de 179.475 triângulos.
- `scientist.glb`: 10.325 triângulos, 66 ossos; conversão do FBX enviado com texturas incorporadas. Ambos têm **Idle, Talk e Walking** criadas sobre os respectivos esqueletos. O salto/giro original **PowerSpinJump** foi preservado no arquivo do cientista, sem ser acionado durante conversas.
- A marcha lenta mantém uma pose de espera quando o personagem está parado. O movimento usa a velocidade normal do clipe. Não cria patrulhas novas. A pausa e a morte congelam as animações.
- A médica mede 1,75 m e os cientistas medem 1,72 m. Cada cientista usa seu próprio esqueleto e compartilha a geometria e as texturas do modelo. Carregamento uma vez por tipo e missão, proteção contra respostas atrasadas e modelo procedural de reserva em caso de falha.
- Disparos com clarão reutilizado na boca da arma (menor com silenciador) e camada de ruído filtrado no som procedural. Sem imagens, luzes dinâmicas ou arquivos de áudio adicionais.
- Preparação anterior à v2.2 com `tools/prepare-npcs.py` com Blender e `tools/compress-glb-textures.py` com Pillow. Preservam geometria, UV e pesos; texturas de cor/normal em 2048 px e metal/roughness em 1024 px.
- Validação: `node tests/check.cjs` inclui os GLBs com o carregador Three.js real, vértices animados finitos, esqueletos independentes, posição/altura, pausa, morte, recursos compartilhados, resposta atrasada, fallback, clarão e áudio. Prévia dos dois modelos renderizada no Blender. O teste WebGL `tests/player-model-browser.cjs` continua bloqueado neste ambiente pelo erro de sockets do Chromium; não houve validação completa jogando as fases no navegador.

## Jogador GLB — modelo 007 enviado

- `assets/models/007.glb`: modelo otimizado com 1.888.040 bytes, 36.524 triângulos, 21.794 vértices, 32 ossos e três texturas incorporadas.
- Animações `Walking` e `Running` preservadas. Escala normalizada para 1,85 m, corpo visível ao olhar para baixo e parte superior recortada apenas em primeira pessoa para evitar a cabeça dentro da câmera. Armas, mira e colisão existentes mantidas.
- O novo personagem substitui o corpo procedural no salto da Dam; arnês, corda e câmera continuam na sequência existente. O arquivo não possui animação de salto: a cena usa a pose parada da caminhada e o movimento cinematográfico do ator.
- Carregamento único ao iniciar uma missão, com reutilização entre mapas; falha no download não bloqueia a campanha e permite tentar novamente ao reabrir a missão. Three.js r128 e GLTFLoader da mesma revisão incluídos localmente em `vendor/`.
- `node tests/check.cjs` inclui carregamento real da geometria, skin e clips; em Node, apenas a decodificação das imagens é substituída. Testa pausa, corpo, salto, reinício e troca para Facility.
- Teste adicional com WebGL: servir a raiz via HTTP e executar `GAME_TEST_URL=http://127.0.0.1:8765 node tests/player-model-browser.cjs` com Playwright/Chromium instalados. A execução local passou no Chromium com SwiftShader. O desempenho em hardware físico ainda precisa ser medido.

## Headshot — eliminação em qualquer dificuldade

Um tiro na cabeça elimina o guarda em Agent, Secret Agent e 00 Agent, independentemente da arma e da vida restante. O dano dos tiros no corpo permanece igual. Regressão automatizada em `tests/headshot.cjs`, incluída em `node tests/check.cjs`.

## Auditoria geral das 10 fases — v2.0.5

**Abrangência:** Dam, Facility, Runway, Surface 1, Bunker 1, Silo, Frigate, Surface 2, Bunker 2 e Statue. A revisão utilizou o código original de construção de cada mapa e foi integrada ao sistema de testes contínuos.

**Corpos desaparecem após cinco segundos de jogo:**
- Guardas abatidos em qualquer uma das dez fases, incluindo reforços criados dinamicamente, permanecem por **5 segundos de tempo de jogabilidade**; depois o corpo é removido da cena. A pausa e as cutscenes não aceleram o contador.
- Cientistas abatidos em missões que continuam após o disparo também desaparecem após cinco segundos. Regras de falha por morte de aliados/reféns permanecem intactas.
- A remoção preserva a contagem de abates e impede que corpos invisíveis gerem alertas de descoberta. Geometrias são descartadas; materiais comuns a vários guardas só são descartados após o último usuário ser removido.

**Correções sistêmicas:**
- Ao selecionar uma missão diferente no dossiê, os guardas do mapa anterior e partículas de faísca antigas deixam de ser renderizados.
- Ao carregar novamente **Dam, Facility ou Runway**, a iluminação de fundo/neblina é redefinida para a identidade correta; não há mais herança do clima de neve ou de um bunker.
- O construtor comum mantém um relatório não destrutivo de integridade (coordenadas, limites, portões e pontos de interação), acessível em `window.GoldenEyeAudit.getReport()`. Não apaga colisores automaticamente para evitar atalhos acidentais.
- Na **Dam**, o teste de rotas detectou que o píer em Z=-44 e a sala de máquinas em Z=-120 tinham coletes/munição e guardas isolados por parapeitos inteiros. Duas aberturas foram criadas sem remover as barreiras de proteção ou afetar o bungee.

**Auditoria automatizada de toda a campanha:** `tests/campaign-audit.cjs` constrói as dez fases usando os módulos reais e testa limites, dimensões de colisores, pontos de spawn, interações, NPCs, itens e guardas. Executa uma busca de caminhos com todos os portões abertos e também compara a área alcançável com os portões fechados; **as oito fases com portões mostraram restrições efetivas**. `tests/global-audit.cjs` testa os cinco segundos, a pausa, as mortes de NPCs, o compartilhamento de materiais, os reforços, a transição e a troca de atmosfera. Ambos rodam junto dos testes anteriores pelo comando `node tests/check.cjs`.

**Limitação:** as verificações são simulações estruturais e de lógica. Não substituem jogar as dez fases completas em PC e celular com WebGL, confirmar a qualidade visual das animações, fotografias, som, interface e acompanhar cada objetivo em tempo real.

## Facility — auditoria de cenário e circulação (v2.0.4)

Revisão estrutural da **segunda fase**, mantendo objetivos, NPCs e três dificuldades do GDD:

- **Banheiros corrigidos:** as quatro portas das cabines agora se ligam às divisórias por dobradiças visíveis e ficam entreabertas, sem colisores invisíveis. Os dois espelhos e os lavatórios estão fixados em uma parede de apoio real atrás das pias; antes o vidro ficava suspenso sem suporte.
- **Laboratórios:** molduras físicas decorativas nas duas janelas de observação, alinhadas ao vão existente e sem criar obstruções na área de caminhada. Bancadas e objetos de laboratório originais preservados.
- **Sala de controle:** a janela para a câmara de engarrafamento era desenhada sobre uma parede inteiriça. A parede foi dividida em painéis laterais, peitoril e verga. A abertura permite enxergar o setor, mas a base conserva a colisão física, impedindo atravessá-la.
- **Passarelas industriais:** a estrutura suspensa da câmara de engarrafamento agora tem **seis pilares** ancorados no piso, travessas e guarda-corpos sem volumes invisíveis. Os itens, cinco tanques, guardas e 006 permanecem alcançáveis.
- **Paredes e teto:** frisos de acabamento encaixados nas paredes e luminárias fixadas à face inferior do teto, sem interferir nas tubulações. Materiais reutilizados em malhas leves, sem novas texturas externas ou sombras adicionais.
- **Progressão:** o guia de objetivos aponta para o leitor do portão 1 enquanto fechado; depois da liberação, indica o portão 2 antes das tarefas que exigem passar para a câmara. Dr. Doak e o decodificador continuam respeitando as regras de cada dificuldade.
- **Regressão e navegação:** `tests/facility-audit.cjs` constrói o cenário real e percorre uma malha de movimento de 0,5m com raio de colisão de 0,48m. Confirma bloqueio dos dois portões fechados, acesso aos leitores, Doak, 006, saída, todos os NPCs, itens e pontos de patrulha após abertura. Também verifica as colunas, o apoio dos espelhos, a abertura real da janela e a limpeza ao trocar de missão. Executado automaticamente em `node tests/check.cjs`.

**Nota:** os testes de geometria e colisão são automatizados; a conferência visual completa com WebGL em PC e celular continua recomendada.

## Runway — portão e itens visuais (v2.0.3)

**Correção da terceira missão (Runway) a partir de captura enviada pelo jogador:**

- **Portão contornável resolvido:** antes, `run_gate_1` ocupava só a faixa central em `Z=27.5`, deixando dois desvios livres entre o portão e os muros do campo aéreo. Adicionadas duas seções sólidas entre o batente e as cercas laterais, atravessando toda a largura transitável; a abertura central mantém **5,8 unidades**, com leitura por **E** no console do lado de entrada, cadeado destrutível e animação deslizante original.
- **Sem objetos atravessando a nova barreira:** caminhão militar movido para depois do checkpoint. Nova travessa superior, faixa refletiva e moldura do portão tornam claro onde abrir.
- **Itens reconhecíveis em 3D:** o coletável **MUNIÇÃO** agora é uma caixa militar com tampa, fecho e cartuchos de latão; o **COLETE** agora tem placas, alças, ombreiras e símbolo, em vez de um cubo azul. Ambos usam halo no chão e etiqueta que fica orientada para a câmera. A identidade visual é aplicada por `addPickup()` a todas as fases, sem alterar raio, quantidade ou efeitos de coleta. Texturas de etiquetas são compartilhadas por tipo e liberadas quando o mapa é descartado.
- **Orientação contextual:** quando `run_gate_1` está fechado, o guia indica o controle do portão antes de apontar ao objetivo seguinte, deixando claro por onde o jogador precisa avançar.
- **Teste de rota real:** `tests/dam-rework.cjs` utiliza busca de caminho com colisores (AABB) e raio de jogador para verificar que a porta fechada impede passagem pelo centro **e pelos dois lados**, e a porta aberta permite atingir todos os objetivos relevantes e os pickups existentes. Os testes rodam em `node tests/check.cjs`.

**Validação:** verificações automáticas concluídas; a experiência final ainda exige teste visual manual no navegador com WebGL.

## Auditoria de cenários — correção de estrutura flutuante (v2.0.2)

Correção da primeira fase a partir de uma captura de tela enviada pelo jogador:

- **Torres suspensas:** duas torres de transmissão de Dam eram chamadas com `buildTransmissionTower(13.5, 18, z)`, mas o segundo parâmetro é a **altura da base**, não o comprimento da estrutura. Agora usam `baseY=0`, com sapatas e bases de concreto apoiadas no reservatório. A torre da sala de máquinas continua apoiada no teto a `4.6` unidades; a de Runway permanece sobre o prédio a `5.2`.
- **Penhascos gigantes retangulares:** retiradas as duas caixas de rocha que formavam paredes imensas ao lado da pista. No lugar, encostas facetadas de poucos polígonos, fora dos limites de movimentação, com montanhas distantes reposicionadas e base apoiada no terreno.
- **Transição entre níveis:** os pontos de ancoragem e salto não persistem nas outras missões.
- **Otimização comum a todas as missões:** `DamLevelBuilder.clear()` agora descarta geometrias, materiais e texturas da fase anterior quando o jogador reinicia ou muda de missão. Os recursos compartilhados são liberados uma única vez, sem afetar os modelos do jogador e das armas.
- **Testes preventivos:** `tests/dam-rework.cjs`, chamado por `node tests/check.cjs`, confere a altura das três torres na Dam, a torre de Runway, a ausência dos grandes cubos, as colisões da plataforma de salto, a limpeza ao entrar em Facility/Runway e a liberação de memória.

Os testes simulados aprovam estrutura e lógica; uma conferência visual com WebGL real ainda é necessária. O trabalho visual detalhado começou em **Dam** e continuou em **Runway (v2.0.3)** e **Facility (v2.0.4)**. As demais missões podem receber auditorias semelhantes.

## Melhorias da primeira missão — Dam v2.0.1

Atualização corretiva focada na primeira missão, sem modificar o roteiro ou objetivos das outras fases.

**Plataforma de salto reconstruída:** a passarela original ficava além do limite de movimento do jogador e atrás de um parapeito contínuo. Corrigimos a abertura na parede da barragem, o limite horizontal **apenas** na região do bungee, a superfície de aço, os corrimãos, os suportes, as faixas de segurança, o guincho/âncora e o círculo de salto na ponta. Use **E** na borda iluminada depois de cumprir os objetivos necessários da dificuldade.

**Cinemática do bungee:** ao executar o salto, o personagem aparece em terceira pessoa, com arnês e corda conectados à plataforma. A sequência percorre preparação, lançamento, descida acompanhando o paredão e rebote da corda. A câmera tem múltiplos ângulos, há névoa leve próxima da água e as legendas mudam conforme a etapa. O corte dura cerca de 6 segundos e pode ser pulado pelos controles existentes. A fase Facility permanece desbloqueada ao concluir Dam.

**Guardas melhorados na Dam:** proteção adicional no uniforme (alças, joelheiras, rádio, coldre), detalhes por função e reação ao dano. Os guardas abatidos não caem instantaneamente para uma pose atravessada; a queda e a posição do corpo são interpoladas. Guardas em alerta podem avisar um companheiro próximo **apenas com visão desobstruída**, sem alerta global ou soldados infinitos. O combate, patrulhas e as dificuldades das demais missões não foram alterados.

**Validação automatizada:** `tests/dam-rework.cjs`, integrado ao `node tests/check.cjs`, constrói a geometria real da fase e testa a passagem no parapeito, o raio da plataforma, a exclusão de atalhos fora da área, a câmera/corda do salto, morte animada e comunicação de esquadrão. Não substitui jogar a fase inteira em um navegador com WebGL e verificar o resultado visual.

## Missão 10 — Statue (v2.0): Parque das Estátuas

**St. Petersburg — investigação no parque noturno.** Nova fase 3D procedural baseada na seção 7.10 do GDD: parque extenso com 12 esculturas de pedra e bronze em pedestais, monumento/obelisco, ruínas, túneis em arcos, clareiras ligadas por caminhos, helicóptero abandonado, iluminação noturna, nove patrulhas finitas e cobertura tática. Otimizada com materiais compartilhados, neblina falsa de **9 planos translúcidos**, poucos pontos de luz e **130 partículas em um único objeto Points**, sem downloads de modelos ou faixas de áudio.

**Roteiro fiel, em ordem:** (1) procurar e falar com **Valentin**, que revela o local de **Janus**; (2) confrontar Janus junto ao obelisco; (3) investigar o **helicóptero** abandonado; (4) encontrar e resgatar **Natalya**; (5) retornar à aeronave e recolher o **gravador de voo**, que fica invisível e indisponível até o resgate; (6) sair do parque. Contatos e pistas não podem ser acionados fora dessa ordem. Encontros principais reproduzem microcenas de câmera e diálogo: o jogo congela o movimento por poucos segundos, retoma o FPS e não marca outros objetivos automaticamente.

- **Agent e Secret Agent (5 diretivas):** Valentin, Janus, helicóptero, Natalya e saída, com dificuldade de combate diferente. O gravador fica disponível opcionalmente após o resgate.
- **00 Agent (6 diretivas):** mesmas tarefas, mas exige recuperar o gravador antes da saída.
- **Pistas sonoras direcionais:** pequenos sinais procedurais no canal esquerdo/direito conforme a posição do próximo objetivo, respeitando a opção de som desligado e sem arquivos externos.
- **Persistência:** conclua Bunker 2 para liberar Statue; progresso e recordes anteriores de Bunker 2 também são reconhecidos.

Código: `src/statue-v2-0.js`. O teste `tests/statue.cjs`, executado por `node tests/check.cjs`, simula rotas navegáveis, sequência de contatos, microcenas, desbloqueio tardio do gravador, proteção de Natalya, saída e compatibilidade de salvamento. Testes automatizados não substituem uma partida real em navegador com WebGL.

**Próxima missão do GDD:** Archives (ainda não implementada).

## Missão 09 — Bunker 2 (v1.9): Fuga com Natalya

**Severnaya — complexo subterrâneo de detenção.** Nova missão baseada na seção 7.09 do GDD, com celas, arquivos, monitores, 3 portões, 4 câmeras destruíveis, 8 patrulhas iniciais e, no máximo, 2 reforços após alerta. Cenário gerado com geometria procedural leve, mantendo compatibilidade com GitHub Pages. Bunker 2 é desbloqueado após concluir Surface 2 e também reconhece recordes anteriores.

**Dificuldades:**
- **AGENT (2 diretivas):** recuperar fita de vídeo e escapar com Natalya viva.
- **SECRET AGENT (3 diretivas):** comparar registros, recuperar fita e escapar com Natalya viva.
- **00 AGENT (5 diretivas):** comparar registros de funcionários e baixas; recuperar fita; destruir as 4 câmeras (por tiro ou sabotagem próxima); obter manual GoldenEye; escapar com Natalya.

**Como jogar:** use **E** para abrir portões e libertar Natalya. Ao se aproximar dela novamente, **E** alterna **SEGUIR / AGUARDAR**. Ela percorre o corredor com pontos de passagem, aguarda em portas fechadas, não atravessa paredes e pode se abaixar sob ameaça. O painel no HUD exibe postura, saúde e distância da aliada. Natalya pode sofrer dano dos guardas e um disparo direto contra ela faz a missão fracassar. A saída final só libera após os objetivos concluídos **e Natalya dentro do raio de evacuação**. Dois registros devem ser lidos antes da comparação; a fita e o manual são itens independentes. O guia contextual aponta registros e câmeras restantes.

**Testes:** `node tests/check.cjs` inclui `tests/bunker2.cjs`, que simula portões, alcance de objetivos, arquivo, câmeras, ordens de seguir/aguardar, escolta real até a saída, morte da aliada, reforços e desbloqueio antigo. Testes automáticos não substituem validar a experiência completa no navegador WebGL.

**Próxima missão após Bunker 2:** Statue (implementada na v2.0).

## Missão 08 — Surface 2 (v1.8): Retorno a Severnaya

**Mesmo campo nevado, nova contraoperação.** A missão preserva as quatro cabanas, a antena, a neve e a entrada por ventilação de Surface 1; o código chama o construtor do mapa da quarta missão em vez de manter outra cópia. Novos reforços: **12 soldados, 4 câmeras com visão obstruída pelos colliders, 2 holofotes, barricadas, posto de controle trancado, helicóptero de apoio** e nevasca de **440 partículas em um único objeto Points**. Atmosfera mais fria, com névoa controlada.

**Objetivos por dificuldade:**
- **AGENT (2):** neutralizar o helicóptero e entrar no bunker.
- **SECRET AGENT (3):** interromper enlace, neutralizar o helicóptero e entrar no bunker.
- **00 AGENT (4):** desativar vigilância, interromper enlace, neutralizar helicóptero e entrar no bunker.

O controle CCTV está na cabana leste; o terminal de enlace fica no posto de rádio a oeste; a aeronave está no heliponto do setor norte e só pode ser acessada após abrir o checkpoint de segurança. A neutralização deixa **helicóptero inclinado, rotores parados e fumaça visível**, sem continuar operacional. **A saída somente conclui a missão quando as diretivas daquela dificuldade forem cumpridas**.

A fase é liberada após concluir **Frigate**, com progresso salvo no `localStorage` quando disponível. A próxima fase do GDD é **Bunker 2**, ainda em desenvolvimento.

Arquivos: `src/surface2-v1-8.js` e `tests/surface2.cjs`. O comando `node tests/check.cjs` valida sintaxe e simula a navegação pelo portão para evitar atalhos, os objetivos, o desbloqueio e a compatibilidade com Surface 1. Esses testes não substituem uma sessão completa no navegador com WebGL.

## Missão 07 — Frigate (v1.7)

**Monte Carlo — operação na fragata.** Novo navio jogável com convés, porto, passagens estreitas, quatro cabines, três portões, caixas de cobertura, oito guardas, três câmeras, quatro reféns, duas bombas e heliponto com um helicóptero rastreável. O cenário é procedural, sem modelos ou texturas extraídos do jogo comercial. A missão **Frigate libera após concluir Silo** e mantém desbloqueio em `localStorage` quando disponível.

Objetivos por dificuldade:
- **AGENT:** libertar pelo menos dois reféns, instalar rastreador no helicóptero identificado e evacuar (3 diretivas).
- **SECRET AGENT:** libertar pelo menos três reféns, desarmar bomba da ponte, instalar rastreador e evacuar (4).
- **00 AGENT:** libertar quatro reféns, desarmar as bombas da ponte e das máquinas, instalar rastreador e evacuar (5).

Interações: **E** para libertar refém (sem matar refém por eliminação automática de captor), desarmar bomba (3 s por dispositivo; cancelamento ao afastar e pausa congela tempo) e aplicar rastreador ao helicóptero certo. Um tiro direto em refém causa falha. Reféns assustados se abaixam e, quando resgatados, recuam para uma posição mais protegida. A saída final só funciona depois de cumprir as diretivas da dificuldade. **Surface 2** permanece em desenvolvimento.

O guia de objetivos **H** identifica os reféns restantes e as demais tarefas. `src/frigate-v1-7.js` implementa o cenário e sua lógica; `tests/check.cjs` verifica carregamento, sintaxe e elementos essenciais. Foram realizados testes simulados adicionais de caminhos, portões, reféns, desarme, rastreador e falha de missão; não substituem testes visuais completos com WebGL.

## Missão 06 — Silo (v1.6) e agachamento aperfeiçoado

**Nova fase Kirghizstan / Silo:** instalação militar de lançamento com dois foguetes em escala, passarelas, portas blindadas, painéis, quatro câmeras, oito patrulhas, cientistas e elevador final. Desbloqueada após concluir Bunker 1. Toda a geometria é procedural e criada com as primitivas 3D existentes.

- **AGENT:** instalar explosivos nas duas salas de combustível e chegar ao elevador (3 objetivos / 7 min).
- **SECRET AGENT:** explosivos, fotografia de satélite, telemetria e evacuação (5 objetivos / 6 min).
- **00 AGENT:** explosivos, foto, telemetria, circuitos, proteção de cientistas e evacuação (7 objetivos / 5 min).
- O **cronômetro só começa quando o jogador interage com o terminal inicial**, não durante a carga ou cutscene. Ao pausar, o tempo congela; ao zerar, a missão falha. O elevador só permite sair depois de cumprir os objetivos.
- Alarme e iluminação vermelha progressiva, checagem do enquadramento da foto com mira e linha de visão. O próximo cenário do GDD é **Frigate**, ainda não implementado.

**Agachar e levantar (todas as fases):** use **Ctrl ou C no teclado**, **B/Círculo no controle** ou botão **AGACHAR/LEVANTAR** em dispositivo com toque. A câmera e a arma baixam, a velocidade cai, a colisão usa altura menor e **o personagem não consegue levantar se houver teto baixo**. O HUD informa EM PÉ / AGACHADO e o botão reflete o estado.

**Validação:** verificação estática automatizada em `node tests/check.cjs` e 17 testes simulados adicionais de colisões, navegação, ativação e pausa do temporizador. Ainda não representam testes visuais completos em diferentes dispositivos WebGL.

## Missão 05 — Bunker 1 (v1.5)

Novo centro subterrâneo de Severnaya, inspirado no GDD, com três portas de segurança, cinco câmeras, postos de monitoramento, oito patrulhas e equipamentos de inteligência. **Bunker 1 é desbloqueado ao concluir Surface 1**; o progresso é salvo em `localStorage` quando disponível.

Objetivos por dificuldade:

- **AGENT:** ativar computador, baixar dados, sair pelo acesso de manutenção (3).
- **SECRET AGENT:** copiar a chave GoldenEye sem retirar a original, iniciar computador, copiar dados, sair (4).
- **00 AGENT:** neutralizar vigilância, copiar chave preservando original, ativar computador, baixar dados, fotografar tela central e sair (6).

A ordem é aplicada quando necessária: computador exige cópia prévia da chave nas dificuldades que a requerem; download leva **4 segundos** e é cancelado se o jogador se afasta; fotografia só vale após o download, com enquadramento correto e linha de visão. O sistema impede repetir objetivos já realizados. A próxima fase do GDD, **Silo**, ainda não está implementada.

Arquivo: `src/bunker-v1-5.js`; os testes automáticos `node tests/check.cjs` verificam a carga e a presença das mecânicas. Também foram executados testes simulados de caminhos, portões e sequência das interações. Essa validação não substitui testes visuais em WebGL no navegador.

## Missão 04 — Surface 1 (v1.4)

Novo setor jogável de Severnaya baseado no GDD: cenário nevado amplo com trilhas laterais, três instalações principais, montanhas, antena de rádio, patrulhas, neve procedural leve e entrada de ventilação.

- **AGENT (2 objetivos):** cortar as comunicações e entrar pela ventilação.
- **SECRET AGENT (3 objetivos):** cortar comunicações, recuperar planos no cofre e sair pela ventilação. É obrigatório encontrar a chave para abrir o cofre, mesmo quando isso não é uma diretiva separada.
- **00 AGENT (4 objetivos):** desligar antena, obter a chave, recuperar planos e acessar a ventilação.
- A **chave** está na cabana leste; o **painel de rádio** fica na instalação oeste; o **cofre** fica no edifício mais ao norte; a **saída** é uma torre de ventilação no extremo norte.
- A conclusão de Runway libera Surface 1 nesta sessão e salva o desbloqueio em `localStorage` quando disponível; a próxima fase, Bunker 1, ainda não está implementada.
- Arquivo: `src/surface-v1-4.js`, carregado depois dos demais módulos. O teste `node tests/check.cjs` inclui verificações de integração e sintaxe dessa fase.

**Limitações:** geometria e cutscenes são protótipos procedurais inspirados no GDD; ainda é preciso testar percursos completos e desempenho em navegadores com WebGL. Não há assets extraídos do jogo original.

## Melhorias de fases — v1.3

- **IA dos guardas:** busca pela última posição observada após perda de visão, tentativa de cobertura quando atingidos, desvio tático em áreas abertas e reação local à descoberta de guardas abatidos. A detecção respeita colisão e linha de visão, sem informar a posição atual do jogador através das paredes.
- **Facility:** sinalização adicional de portas com código de cores (vermelho = acesso restrito, amarelo = pronto para abrir, azul = abrindo, verde = aberto); interação prioriza o dispositivo mais próximo e a porta final se abre durante a sequência de fuga.
- **Runway:** decolagem com progressão de altitude e câmera externa suavizada, hélices aceleradas e poeira leve de pista durante a saída.
- **Dam:** continua com a sequência de modem → interceptação e melhorias de colisão/objetivos da versão anterior.
- **Qualidade:** `src/tactics-v1-3.js` é carregado depois de `src/mission-enhancements.js`; `node tests/check.cjs` verifica sintaxe dos scripts, ordem de carregamento e presença dos elementos principais. O workflow `Verificar código do jogo` executa essas verificações sem assumir a publicação.

**Limitação:** os testes automatizados e os testes com simulações não substituem sessões completas de QA visual nas três fases. IA de cobertura e extração cinematográfica são aprimoramentos deste protótipo, não reconstruções validadas quadro a quadro do N64.

## Melhorias de fases — v1.2

- **Dam:** a interceptação do backup agora exige instalar o modem no terminal primeiro.
- **Facility:** alarmes visuais de emergência e reação de proteção dos cientistas após a primeira sabotagem de tanque.
- **Runway:** tanque com colisão mais larga, saída com objetivos pendentes sem desembarque forçado, e fumaça temporária nas defesas destruídas.
- **Três missões:** guardas respeitam obstáculos físicos; orientação contextual apresenta objetivo, direção e distância. Pressione **H** para mostrar/ocultar.
- Arquivos: `src/mission-enhancements.js` contém essas melhorias, carregadas após `src/game.js`.

**Validação:** sintaxe verificada no Node.js e sete testes locais de regressão nos comportamentos principais. Estes testes não substituem QA visual de todas as rotas em navegadores com WebGL.

## Controles

Teclado/mouse: WASD mover, mouse mirar, clique esquerdo atirar, direito zoom, E interagir, R recarregar, Ctrl ou C agachar/levantar, G plantar mina, F detonar, 1–3 trocar arma, Esc/Tab pausar, H mostrar/ocultar guia de objetivos.

Gamepad padrão: analógicos para mover/mirar, RT/R2 disparar, LT/L2 zoom, X/Quadrado interagir, Y/Triângulo recarregar, B/Círculo agachar, LB/L1 plantar, RB/R1 detonar, Menu/Options pausa.

## Direitos e limites

Projeto **não oficial e de estudo**. GoldenEye 007, James Bond e conteúdo relacionado pertencem aos respectivos titulares. A publicação do código não concede licenças sobre marcas, enredo ou materiais protegidos. Não foram incluídos ROMs, vozes, música ou modelos extraídos do original. A campanha de 20 fases, o multiplayer e o modo mobile estão fora desta versão.
