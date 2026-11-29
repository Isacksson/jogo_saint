// Câmera com follow suave, presa aos limites do mapa atual

import { TILE_PX, VIEW_W, VIEW_H } from './constants.js';

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
  }

  follow(targetX, targetY, dt, map, snap = false) {
    const goalX = targetX - VIEW_W / 2;
    const goalY = targetY - VIEW_H / 2;
    if (snap) {
      this.x = goalX;
      this.y = goalY;
    } else {
      // interpolação exponencial independente de framerate
      const k = 1 - Math.pow(0.02, dt);
      this.x += (goalX - this.x) * k;
      this.y += (goalY - this.y) * k;
    }
    const maxX = map.w * TILE_PX - VIEW_W;
    const maxY = map.h * TILE_PX - VIEW_H;
    // salas menores que a tela (interiores) ficam centradas
    this.x = maxX < 0 ? maxX / 2 : Math.max(0, Math.min(maxX, this.x));
    this.y = maxY < 0 ? maxY / 2 : Math.max(0, Math.min(maxY, this.y));
  }
}
