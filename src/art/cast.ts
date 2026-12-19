import allyBin from './models/ally.bin?inline';
import allyJoints from './models/ally.json';
import alphaBin from './models/boss_alpha.bin?inline';
import alphaJoints from './models/boss_alpha.json';
import armoredBin from './models/boss_armored.bin?inline';
import armoredJoints from './models/boss_armored.json';
import butcherBin from './models/boss_butcher.bin?inline';
import butcherJoints from './models/boss_butcher.json';
import matriarchBin from './models/boss_matriarch.bin?inline';
import matriarchJoints from './models/boss_matriarch.json';
import heroineBin from './models/heroine.bin?inline';
import heroineJoints from './models/heroine.json';
import womanBin from './models/zombie_f.bin?inline';
import womanJoints from './models/zombie_f.json';
import manBin from './models/zombie_m.bin?inline';
import manJoints from './models/zombie_m.json';
import { readModel } from './model';

/** Elenco do jogo. Cada modelo so e lido quando entra em cena. */
export const CAST = {
  heroine: () => readModel(heroineBin, heroineJoints), ally: () => readModel(allyBin, allyJoints),
  man: () => readModel(manBin, manJoints), woman: () => readModel(womanBin, womanJoints),
  butcher: () => readModel(butcherBin, butcherJoints), alpha: () => readModel(alphaBin, alphaJoints),
  matriarch: () => readModel(matriarchBin, matriarchJoints), armored: () => readModel(armoredBin, armoredJoints),
};
