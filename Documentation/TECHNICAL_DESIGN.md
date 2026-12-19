# TECHNICAL DESIGN v0.3

## 1. Ambiente

| Item | Escolha | Motivo |
|---|---|---|
| Base 3D | **Three.js** (WebGL 2) | Sem instalação no computador; joga-se por link |
| Linguagem | TypeScript | Erros aparecem antes de rodar |
| Compilação | Vite, saída em um único `index.html` | Fácil de hospedar e empacotar |
| Testes | Vitest + navegador automatizado | Regras conferidas em milissegundos |
| Interface | HTML e CSS sobre o 3D | Texto nítido e acessível |
| Física | Nenhuma | Contas de distância bastam |

**Decisão de 19/12/2026:** a Unity foi trocada por Three.js por falta de espaço no computador do dono do projeto.
**O que se perde:** rende menos que um jogo nativo, não tem editor visual de cenas e o APK exige um passo extra.
**Quando rever:** se a Etapa 3 (horda) não segurar 30 FPS no celular de teste.

**Android.** Na Etapa 8 o jogo será empacotado com Capacitor, gerando o APK num serviço online. Ainda não testado. Para a Play Store: API alvo 36 e páginas de 16 KB ([API alvo](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en), [16 KB](https://developer.android.com/16kb-page-size)).

## 2. Ideia central

Separar **regras** de **aparência**.

- **Regras** (`src/domain`): a batalha inteira em números, sem 3D nem tela. Um robô joga centenas de partidas em segundos.
- **Aparência** (demais pastas): lê as listas e os eventos da batalha e mostra modelos, sons e telas.

## 3. Pastas

```text
src/
├── config.ts      números ajustáveis: faixas, armas, fases
├── domain/        battle (regras), formation, laneMotion, cameraPose, frameStats, rng
├── core/          Game (estados e laço), CameraRig, settings (ajustes e progresso)
├── player/        DragInput (toque)
├── world/         BattleView (desenha a batalha), bridge, atmosphere
├── art/           Kit (esculpe formas), characters, Crowd, poses, Glyphs, palette
├── audio/         Sound (todos os sons, sintetizados)
└── ui/            Hud, estilos
tests/             battle.test (regras), bots e balance.test (dificuldade)
```

## 4. Como funciona

**Tempo fixo.** A batalha anda em passos de 1/60 s. Celular lento desenha menos quadros, mas joga a mesma partida.

**Multidão.** `Crowd` usa um esqueleto invisível de 17 ossos: faz a pose de uma pessoa, guarda numa textura, faz a da próxima. A placa de vídeo lê a textura e dobra a pele. Cada multidão inteira é **um** desenho. As mãos acham o fuzil por cinemática inversa (`poses.ts`).

**Modelos.** Formato próprio compacto, embutido no jogo (`model.ts`), gerado em `Tools/models`.

**Resolução adaptativa.** Se o jogo passa 1,5 s abaixo de 45 FPS, a resolução baixa um degrau; no limite, as sombras desligam.

**Portões.** Não há colisão física. Quando a linha do portão passa pela heroína, olhamos de que lado ela está. Num par, a linha do meio separa: sempre um, nunca os dois.

**Tiros.** Andam em linha reta; cada um testa o trecho percorrido no passo, então não atravessam alvos mesmo rápidos.

**Neon.** Cada vértice guarda seu próprio brilho. Roupa e luz usam o mesmo material, sem efeito de tela caro.

**Números 3D.** Todos os dígitos saem de uma textura só, numa chamada.

**Estados:** `menu → playing ⇄ paused → won | lost`. Dentro da partida: `run → arena`.

**Salvamento.** Ajustes e fase liberada ficam no navegador. Dado corrompido é ignorado. O navegador pode apagar; no APK passaremos a gravar em arquivo.

## 7. Desempenho

Metas: 30 FPS estáveis em aparelho intermediário (33,3 ms por quadro); 60 FPS nos compatíveis (16,6 ms). **Nada medido ainda.**

| Risco | Gravidade | Prevenção | Sinal de alerta |
|---|---|---|---|
| Muitos personagens animados | Alta | Teto de 130 zumbis e 30 pessoas desenhadas; pool; desenho em lote | Custo de animação subindo com a horda |
| Brilho (bloom) e transparência cyberpunk | Alta | Sem bloom: halo em textura, já em uso no núcleo da mochila | GPU é o gargalo |
| Aquecimento reduz o desempenho após minutos | Alta | Teste contínuo de 15 min; limite de FPS selecionável | FPS cai com o tempo |
| Coletor de lixo causa engasgos | Média | Nenhum objeto novo por quadro em combate | Picos no profiler |
| Muitas luzes | Média | 1 direcional; neon é material emissivo, não luz | Draw calls altas |
| Sombras | Média | Sombra redonda falsa sob personagens na baixa | Custo de sombras |
| Compilação de shaders na primeira aparição | Média | Aquecer shaders no carregamento | Engasgo no primeiro efeito |
| Tela cortada e telas largas | Baixa | Área segura; teste em 16:9 e 20:9 | Botão coberto |

Qualidade: Baixa (resolução até 0,8x, sem sombra real), Média (até 1,5x), Alta (até 2x).

## 8. Testes

- **Regras (`npm test`):** portões, combate, formação, limites, câmera, dificuldade.
- **Dificuldade (`npm run balance`):** robôs jogam 8 fases.
- **Navegador automatizado:** abrir, jogar, pausar, reiniciar, correr 5 min sem erro.
- **Aparelho:** toque, FPS, memória, aquecimento.

Vocabulário obrigatório nas entregas: **revisado**, **implementado**, **compilado**, **testado em navegador de mesa**, **testado em dispositivo**. Um nunca é usado no lugar do outro.

## 9. Convenções

- Código em inglês, textos do jogo e documentação em português.
- Classes `PascalCase`, variáveis `camelCase`, uma classe por arquivo.
- Sons provisórios com prefixo `PH_`.
- Commits: `DR-012: aplica portão uma única vez`.

## 10. Como rodar no computador (opcional)

Não é necessário para jogar: basta o link. Para mexer no código, com Node.js instalado:
```
npm install
npm run dev      abre o jogo e atualiza ao salvar
npm test         roda os testes
npm run balance  mede a dificuldade com robôs
npm run build    gera dist/index.html
```
