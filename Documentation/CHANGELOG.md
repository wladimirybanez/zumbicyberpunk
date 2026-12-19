# CHANGELOG

## 0.3.0 — 19/12/2026 — Resposta ao primeiro teste do dono do projeto
Retorno recebido: lento, sem dificuldade, personagem quadrada, chefe sempre igual.
- **Ritmo:** corrida de 4,2 para 8 m/s; tiros, zumbis e música mais rápidos.
- **Personagens refeitos** sobre uma base humana CC0 (MakeHuman), com pele contínua e mãos no fuzil. Heroína, aliado, dois zumbis e quatro chefes.
- **Quatro chefes** com aparência e ataques próprios; em dupla a partir da fase 5. Golpes anunciados no chão.
- **Dificuldade:** horda engrossa ao longo da fase, portões −2 no meio dos +1, brutamontes, cargas mais resistentes.
- **Desempenho:** cada multidão é um desenho só; a resolução cai sozinha se o aparelho não acompanhar.
- Corrigido: reforços de chefe se perdiam; dupla podia repetir chefe.
- 24 testes automáticos. Testado em navegador de mesa automatizado. Não testado em celular.

## 19/12/2026 — App Android
- Capacitor 8.7.1, ícone próprio, tela cheia, tela sempre ligada, botão Voltar pausa o jogo.
- Automação do GitHub Actions que monta o APK de teste.

## 0.2.0 — 19/12/2026 — Novo gênero e nova heroína
- Jogo refeito como atirador de portões com multidão.
- Heroína da ficha no lugar do Faísca. Novo cenário: ponte noturna.
- Faixa de +1, horda no centro, cargas que melhoram a arma, "escolha um", arena com chefe.
- Fases sem fim com dificuldade crescente; fase liberada fica salva.
- Som e música sintetizados. Vitória, derrota e escolha de fase.
- Removidos: Faísca, viaduto, trilha de sucata, simulador antigo em Python.
- Compilado. 20 testes automáticos passam. Testado em navegador de mesa automatizado. **Não testado em celular; som não ouvido por uma pessoa.**

## 0.1.0 — 19/12/2026 — Etapa 1
- Motor trocado de Unity para Three.js (falta de espaço no computador).
- Implementado: pista reciclável, Faísca animado, toque relativo, câmera para retrato e paisagem, pausa, sensibilidade, inversão, qualidade, medidor de FPS por orientação.
- Extra: trilha de sucata de treino.
- Compilado. 14 testes automáticos passam. Testado em navegador de mesa. **Não testado em celular.**

## 19/12/2026 — Etapa 0
- Criados: GDD, TECHNICAL_DESIGN, ART_BIBLE, AUDIO_BIBLE, TASKS, README (revisados, aguardando aprovação).
- Criado e executado: `Tools/balance_sim.py`.
- Direção definida pelo dono do projeto: sobreviventes em estilo cyberpunk.
- Nenhum código de jogo escrito. Nada compilado nem testado em dispositivo.
