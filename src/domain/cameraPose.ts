/** Enquadramento para cada formato de tela. t = 0 e retrato; t = 1 e paisagem. */
export function runPose(aspect: number) {
  const t = Math.max(0, Math.min(1, (aspect - 0.5) / 1.1));
  const mix = (portrait: number, landscape: number) => portrait + (landscape - portrait) * t;
  return { fov: mix(60, 46), back: mix(9.2, 8.4), height: mix(9.4, 6.2), lookAhead: mix(8, 8), followX: mix(0.52, 0.4) };
}
