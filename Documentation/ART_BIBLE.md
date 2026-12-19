# ART BIBLE v0.3

## A heroína

Referência oficial: `referencias/heroina-ficha.png`, fornecida pelo dono do projeto.

O que o modelo atual já traz da ficha: rabo de cavalo preto e roxo com mechas soltas, franja, jaqueta curta preta aberta, caveira neon nas costas, no ombro e no top, barriga à mostra, cinto com bolsas marrons e corrente, dispositivo ciano, calça cargo com tiras e coldres, joelheiras, botas com sola neon, luvas, fuzil com faixas ciano e roxa.

Corpo, rosto e esqueleto partem da base humana do **MakeHuman (CC0)**. Roupas, cabelo, caveiras e fuzil são feitos por código em `Tools/models`. É low-poly estilizado: fiel à ficha, mas abaixo do realismo da ilustração.

Aliado, zumbis e chefes usam a mesma base, com formas, roupas e cores próprias. Para refazer: ver `Tools/models/README.md`.

## Paleta (`src/art/palette.ts`)

| Função | Cor |
|---|---|
| Heroína, caveira, ×2 | roxo `#A626FF` |
| +1, tiros, aliados | ciano `#2BE8F0` |
| Roupa | grafite `#2D2A38` |
| Detalhe claro | `#CFCAD8` |
| Carga | amarelo `#FFC93C` |
| Perigo, −N, chefe | vermelho `#FF4A3D` |
| Zumbis | verde doente `#A3C774` |

Roxo, ciano, grafite e claro vêm da ficha.

## Leitura antes de beleza

- Chão claro, personagens escuros com contorno de luz.
- Verde é só dos zumbis.
- Número branco com borda escura em tudo que importa.
- Bônus e perda nunca dependem só da cor: sempre `+`, `×` ou `−`.

## Cenário

Ponte suspensa em ruínas, noite roxa, lua, torres com letreiros falhando e névoa embaixo. Linha ciano separa a faixa do +1; linha amarela separa a das cargas.

## Originalidade

As capturas de outros jogos serviram só para entender a estrutura das faixas. Nenhum personagem, cenário, logotipo ou imagem deles está no projeto.
