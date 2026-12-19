# DEAD RUN — GDD v0.2

19/12/2026. O conceito mudou a pedido do dono do projeto: de corrida com portões para **atirador de portões com multidão**.

## O jogo em um parágrafo

Uma heroína cyberpunk avança por uma ponte à noite, atirando sem parar. O jogador só desliza o dedo para os lados. A horda vem pelo **meio**. À **esquerda**, portões **+1** trazem aliados que também atiram. À **direita**, **cargas** blindadas com um número de vida: quem destrói ganha uma arma melhor para o esquadrão inteiro. No fim, a arena: a horda final e o chefe.

**Nome do gênero:** *crowd shooter* ou *gate runner*. Referências de estrutura: jogos de multidão com portões. Nomes, personagens, cenário, interface e código são próprios.

## A decisão a cada segundo

Os tiros seguem **em linha reta**. Onde você está é o que você acerta.

| Faixa | Ganha | Perde |
|---|---|---|
| Esquerda (+1) | Mais gente atirando | O meio fica livre e a horda chega |
| Meio | Segura a horda | Não cresce |
| Direita (carga) | Arma melhor para todos | Passa tempo sem matar zumbis; se bater na carga, perde 2 |

Uma ou duas vezes por fase aparece **"escolha um"**: ×2 de um lado, −N do outro.

## Regras

| Regra | Valor |
|---|---|
| Início | 1 pessoa na fase 1; +1 a cada duas fases, até 6 |
| +1 | Grupos de cinco, depois uma pausa |
| Contato com zumbi | −1 pessoa, e o zumbi some |
| Portão negativo | Nunca deixa menos de 1 |
| Quem cai | Sempre o aliado do fundo; a heroína é a última |
| Chefe encostado | A cada 1,5 s: −3 pessoas e mais 12% do grupo |
| Vitória | Arena limpa |
| Máximo desenhado | 36 pessoas; acima disso o dano é somado |

## Armas

| Nível | Arma | Dano | Tiros/s | Projéteis |
|---|---|---|---|---|
| 1 | Fuzil neon | 1 | 4,5 | 1 |
| 2 | Fuzil de pulso | 1,5 | 5 | 1 |
| 3 | Cano duplo | 1,5 | 5 | 2 |
| 4 | Leque de arco | 1,7 | 5,5 | 3 |
| 5 | Lança-prisma | 2,4 | 6 | 3, atravessa 1 |
| 6+ | Dano +20% por nível | | | |

A arma recomeça no nível 1 a cada fase.

## Inimigos

Errante (todas as fases), Corredor (a partir da 3), **O Açougueiro** (chefe de cada arena). Próximos: Blindado, Explosivo, Vomitador.

## Dificuldade

Fórmulas em `src/config.ts`, função `levelSpec`. Medida com jogadores automáticos, 40 partidas por caso (`npm run balance`):

| Fase | Joga bem | Joga mediano | Erra o "escolha um" | Só pega +1 | Fica parado |
|---|---|---|---|---|---|
| 1 | 100% | 100% | 100% | 100% | 0% |
| 2 | 100% | 100% | 90% | 100% | 0% |
| 3 | 98% | 100% | 90% | 100% | 0% |
| 4 | 100% | 100% | 100% | 75% | 0% |
| 5 | 100% | 100% | 98% | 70% | 0% |
| 6 | 83% | 83% | 85% | 73% | 0% |
| 7 | 75% | 98% | 53% | 83% | 0% |
| 8 | 78% | 85% | 45% | 78% | 0% |

**Pontos a resolver com gente jogando:** nas fases 1 a 3 dá para vencer ignorando as cargas; as fases 1 a 5 podem estar fáceis; o robô "bom" não é melhor que o "mediano" nas fases 7 e 8, então ele mede mal o teto. Robô não é gente: estes números mostram tendência, não a dificuldade real.

## Telas prontas

Menu com escolha de fase, partida, pausa com ajustes, vitória, derrota com dica do que mudar.

## Próximos passos sugeridos

1. Teste no celular: FPS, toque, dificuldade.
2. Modelo 3D definitivo da heroína (ver ART_BIBLE).
3. Novos tipos de zumbi e segundo chefe.
4. Sucata e melhorias permanentes entre fases.
5. Trechos especiais: salto entre pontes, curva, portões em movimento.
6. APK para Android.
