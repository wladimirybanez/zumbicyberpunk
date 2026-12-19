# AUDIO BIBLE v0.2

Todos os sons são **sintetizados em tempo real** em `src/audio/Sound.ts`. Não há arquivos de áudio nem licenças a controlar.

| Evento | Som | Intervalo mínimo |
|---|---|---|
| Tiro | Estalo elétrico; mais denso com grupo grande | 70 ms |
| Acerto em zumbi / carga | Baque seco / metal | 50 ms |
| Eliminado | Batida grave | 70 ms |
| Horda perto | Gemido | 800 ms |
| +1 / ×2 | Duas notas / quatro notas subindo | — |
| −N | Duas notas graves | — |
| Carga destruída | Explosão e arpejo | — |
| Perda | Energia caindo | 120 ms |
| Chefe chega / golpeia | Sirene / impacto grave | — |
| Vitória / derrota | Frase curta | — |

Com 36 pessoas atirando seriam mais de 160 tiros por segundo; por isso o som representa o grupo, não cada tiro.

**Música:** synthwave em 112 BPM gerada por código. Camadas entram conforme a fase avança; na arena todas tocam. Ela baixa sozinha em avisos importantes, sem mexer no volume do jogador.

**Falta:** ouvir em celular e ajustar a mistura; música própria do menu e do chefe.
