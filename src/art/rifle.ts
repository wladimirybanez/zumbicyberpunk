import { Kit } from './Kit';

/** Silhueta do fuzil que flutua sobre a carga. */
export const rifleShape = () => new Kit()
  .box([0.07, 0.11, 0.4], 0xffffff, [0, 0, -0.05]).box([0.05, 0.07, 0.3], 0xffffff, [0, 0, -0.38]).cyl(0.018, 0.018, 0.22, 0xffffff, [0, 0.01, -0.62], [Math.PI / 2, 0, 0], 6)
  .box([0.045, 0.2, 0.08], 0xffffff, [0, -0.14, -0.12], [0.25, 0, 0]).box([0.04, 0.12, 0.05], 0xffffff, [0, -0.1, 0.08], [-0.3, 0, 0]).box([0.05, 0.1, 0.18], 0xffffff, [0, -0.02, 0.24]).box([0.04, 0.05, 0.14], 0xffffff, [0, 0.09, -0.08]).geometry();
