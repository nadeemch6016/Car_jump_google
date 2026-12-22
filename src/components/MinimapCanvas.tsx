import React, { useEffect, useRef } from 'react';
import {
  HIGHWAY_HALF_WIDTH,
  HIGHWAY_MAX_Z,
  HIGHWAY_MIN_Z,
  STUNT_RAMPS,
  WORLD_LANDMARKS,
} from '../game/physics';

interface MinimapCanvasProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  rivals: Array<{ x: number; z: number; color: string }>;
  className?: string;
}

/**
 * Lightweight 2D Canvas radar minimap showing nearby highway lanes, industrial dirt road,
 * yellow stunt ramps, distant landmarks (bridges, towers, base, arch), AI rivals, and player arrow.
 */
export const MinimapCanvas: React.FC<MinimapCanvasProps> = ({
  playerX,
  playerZ,
  playerYaw,
  rivals,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 112;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.5;
    const radius = size * 0.5 - 3;
    const scale = 0.36; // crisp ~150m radar radius showing nearby lanes & upcoming ramp clearly

    // Clip to rounded radar circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Subtle dark slate radar backing (no backdrop-blur over WebGL!)
    ctx.fillStyle = 'rgba(11, 16, 24, 0.84)';
    ctx.fillRect(0, 0, size, size);

    // Faint radar range rings & crosshairs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (const r of [radius * 0.42, radius * 0.74]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, size);
    ctx.moveTo(0, cy);
    ctx.lineTo(size, cy);
    ctx.stroke();

    const toScreenX = (wx: number) => cx + (wx - playerX) * scale;
    const toScreenY = (wz: number) => cy + (wz - playerZ) * scale;

    // Industrial dirt yard & access lane
    const yardX = toScreenX(-51);
    const yardY = toScreenY(-210);
    ctx.fillStyle = 'rgba(155, 118, 76, 0.34)';
    ctx.fillRect(yardX, yardY, 34 * scale, 165 * scale);

    // Divided highway carriageway
    const roadX = toScreenX(-HIGHWAY_HALF_WIDTH);
    const roadY = toScreenY(HIGHWAY_MIN_Z);
    const roadW = HIGHWAY_HALF_WIDTH * 2 * scale;
    const roadH = (HIGHWAY_MAX_Z - HIGHWAY_MIN_Z) * scale;
    ctx.fillStyle = 'rgba(180, 194, 212, 0.28)';
    ctx.fillRect(roadX, roadY, roadW, roadH);
    ctx.strokeStyle = 'rgba(244, 207, 88, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toScreenX(0), roadY);
    ctx.lineTo(toScreenX(0), roadY + roadH);
    ctx.stroke();

    // Yellow stunt ramps
    ctx.fillStyle = '#f5b82e';
    for (let i = 0; i < STUNT_RAMPS.length; i++) {
      const r = STUNT_RAMPS[i];
      ctx.fillRect(
        toScreenX(r.x - r.width * 0.5) - 0.5,
        toScreenY(r.z - r.length * 0.5) - 0.5,
        Math.max(2.5, r.width * scale + 1),
        Math.max(3.5, r.length * scale + 1),
      );
    }

    // Distant landmarks (clamped to radar edge; skip overlapping duplicates cleanly)
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const drawnPoints: Array<[number, number]> = [];
    for (let i = 0; i < WORLD_LANDMARKS.length; i++) {
      const lm = WORLD_LANDMARKS[i];
      let sx = toScreenX(lm.x);
      let sy = toScreenY(lm.z);
      const dx = sx - cx;
      const dy = sy - cy;
      const dist = Math.hypot(dx, dy);
      const maxR = radius - 9;
      if (dist > maxR) {
        sx = cx + (dx / dist) * maxR;
        sy = cy + (dy / dist) * maxR;
      }

      // Skip secondary dot if right on top of a higher-priority marker
      const overlaps = drawnPoints.some(([px, py]) => Math.hypot(px - sx, py - sy) < 9.5);
      if (overlaps) continue;
      drawnPoints.push([sx, sy]);

      ctx.fillStyle = 'rgba(11, 15, 22, 0.94)';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lm.colorHex;
      ctx.lineWidth = 1.15;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillText(lm.shortTag, sx, sy + 0.25);
    }

    // AI rival racers
    for (let i = 0; i < rivals.length; i++) {
      const ai = rivals[i];
      const rx = toScreenX(ai.x);
      const ry = toScreenY(ai.z);
      if (Math.hypot(rx - cx, ry - cy) > radius - 4) continue;
      ctx.fillStyle = ai.color;
      ctx.beginPath();
      ctx.arc(rx, ry, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Player heading arrow & subtle forward view cone (yaw=0 faces -Z = UP on north-up minimap)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-playerYaw);

    ctx.fillStyle = 'rgba(126, 243, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -24);
    ctx.lineTo(10, -24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f4cf58';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5);
    ctx.lineTo(0, 2.6);
    ctx.lineTo(-4.8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Crisp outer gold-tinted radar bezel + North indicator
    ctx.strokeStyle = 'rgba(245, 184, 46, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#0d121a';
    ctx.beginPath();
    ctx.arc(cx, 7, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4cf58';
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', cx, 7.3);
  }, [playerX, playerZ, playerYaw, rivals]);

  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      data-testid="hud-minimap"
      aria-label="Minimap radar"
    >
      <canvas
        ref={canvasRef}
        className="w-[84px] h-[84px] sm:w-[96px] sm:h-[96px] lg:w-[112px] lg:h-[112px] rounded-full shadow-[0_6px_18px_rgba(0,0,0,0.5)]"
      />
    </div>
  );
};
