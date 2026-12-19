# DEAD RUN — GDD v0.3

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
| Início | 1 pessoa na fase 1; +1 a cada duas fases, até 5 |
| +1 | Grupos de cinco, depois uma pausa; da fase 2 em diante alguns viram −2 |
| Brutamontes | Muita vida; encostar custa 5 |
| Contato com zumbi | −1 pessoa, e o zumbi some |
| Portão negativo | Nunca deixa menos de 1 |
| Quem cai | Sempre o aliado do fundo; a heroína é a última |
| Golpe anunciado | Faixa vermelha no chão; 65% de quem estiver dentro cai |
| Chefe encostado | A cada 1,1 s: −4 pessoas e mais 20% do grupo |
| Vitória | Arena limpa |
| Máximo desenhado | 30 pessoas; acima disso o dano é somado |

## Armas

| Nível | Arma | Dano | Tiros/s | Projéteis |
|---|---|---|---|---|
| 1 | Fuzil neon | 1 | 6,5 | 1 |
| 2 | Fuzil de pulso | 1,5 | 7 | 1 |
| 3 | Cano duplo | 1,5 | 7 | 2 |
| 4 | Leque de arco | 1,7 | 7,5 | 3 |
| 5 | Lança-prisma | 2,4 | 8 | 3, atravessa 1 |
| 6+ | Dano +20% por nível | | | |

A arma recomeça no nível 1 a cada fase.

## Inimigos

Errante, Corredor e Brutamontes. Próximos: Blindado comum, Explosivo, Vomitador.

## Chefes

| Fase | Chefe | Ataque | Como vencer |
|---|---|---|---|
| 1 | O Açougueiro | Golpe de cutelo na sua faixa | Sair da faixa vermelha |
| 2 | O Alfa | Troca de lado e salta sobre o grupo | Seguir com a mira e desviar do salto |
| 3 | A Matriarca | Chama reforços e cobre meia ponte | Derrubar rápido |
| 4 | O Blindado | Pancada em meia ponte | Só sente dano com o núcleo do peito aceso |
| 5+ | Dupla diferente a cada fase | Os dois ao mesmo tempo | |

Com menos de 40% de vida, o chefe acelera.

## Dificuldade

Vitórias de robôs, 40 partidas por caso (`npm run balance`). Robô não é gente: mostra tendência.

| Fase | Reação rápida | Média | Lenta | Erra o "escolha um" | Só pega +1 | Parado |
|---|---|---|---|---|---|---|
| 1 | 90% | 78% | 93% | 0% | 0% | 0% |
| 2 | 95% | 63% | 90% | 0% | 0% | 0% |
| 3 | 83% | 98% | 95% | 0% | 0% | 0% |
| 4 | 68% | 70% | 68% | 0% | 0% | 0% |
| 5 | 60% | 50% | 60% | 0% | 0% | 0% |
| 6 | 73% | 58% | 70% | 0% | 0% | 0% |
| 7 | 35% | 68% | 33% | 0% | 0% | 0% |
| 8 | 43% | 68% | 68% | 0% | 0% | 0% |

**Limite conhecido:** o robô rápido não joga melhor que o lento, então a tabela não mede habilidade fina.

## Telas prontas

Menu com escolha de fase, partida, pausa com ajustes, vitória, derrota com dica do que mudar.

## Próximos passos sugeridos

1. Teste no celular: FPS, toque, dificuldade.
2. Modelo 3D definitivo da heroína (ver ART_BIBLE).
3. Novos tipos de zumbi e segundo chefe.
4. Sucata e melhorias permanentes entre fases.
5. Trechos especiais: salto entre pontes, curva, portões em movimento.
6. APK para Android.
