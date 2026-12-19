# Ateliê de personagens

Gera os arquivos de `src/art/models`. Só é preciso para mudar personagens; o jogo já traz os modelos prontos.

1. `pip install numpy scipy matplotlib fast-simplification`
2. Copie do repositório `makehumancommunity/makehuman` (dados CC0) para uma pasta: `3dobjs/base.obj`, `rigs/default.mhskel`, `rigs/default_weights.mhw` e, de `targets/macrodetails`, os `.target` citados em `build.py` e `actors.py`.
3. `MH_DATA=<pasta> python build.py` (todos) ou `python build.py heroine`.

- `human.py`: manequim e pose de descanso
- `sew.py`: recorta, infla, alisa, simplifica e pinta
- `build.py`: heroína · `actors.py`: aliado, zumbis, chefes

Para ver um modelo: `npx vite viewer --config viewer/vite.config.ts`.
