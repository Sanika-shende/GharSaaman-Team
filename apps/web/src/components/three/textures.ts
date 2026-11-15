'use client';

import * as THREE from 'three';

/** Procedural canvas textures so the 3D editor needs no image assets. Cached per key. */
const cache = new Map<string, THREE.Texture>();

function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function shade(hex: string, amt: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt)));
  return `#${c.getHexString()}`;
}

function make(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void) {
  const hit = cache.get(key);
  if (hit) return hit.clone();
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t.clone();
}

/** Planks running along the texture's V axis. One texture tile = 1.2 m × 1.2 m. */
export function woodTexture(color: string) {
  return make(`wood:${color}`, 512, (g, s) => {
    const r = seeded(7);
    const rows = 6;
    const h = s / rows;
    for (let i = 0; i < rows; i++) {
      g.fillStyle = shade(color, (r() - 0.5) * 0.08);
      g.fillRect(0, i * h, s, h);
      for (let k = 0; k < 40; k++) {
        g.strokeStyle = shade(color, -0.06 - r() * 0.06);
        g.globalAlpha = 0.25;
        g.lineWidth = 1 + r() * 1.5;
        g.beginPath();
        const y = i * h + r() * h;
        g.moveTo(0, y);
        g.bezierCurveTo(s * 0.3, y + (r() - 0.5) * 6, s * 0.6, y + (r() - 0.5) * 6, s, y + (r() - 0.5) * 4);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = shade(color, -0.22);
      g.fillRect(0, i * h, s, 2);
      const cut = r() * s;
      g.fillRect(cut, i * h, 2, h);
    }
  });
}

export function herringboneTexture(color: string) {
  return make(`herring:${color}`, 512, (g, s) => {
    const r = seeded(11);
    g.fillStyle = shade(color, -0.15);
    g.fillRect(0, 0, s, s);
    const w = s / 8;
    const l = w * 3;
    for (let y = -l; y < s + l; y += w) {
      for (let x = -l; x < s + l; x += 2 * w) {
        for (const dir of [1, -1]) {
          g.save();
          g.translate(x + (dir === 1 ? 0 : w), y + (x / 2) % w);
          g.rotate((dir * Math.PI) / 4);
          g.fillStyle = shade(color, (r() - 0.5) * 0.12);
          g.fillRect(0, 0, l, w * 0.92);
          g.restore();
        }
      }
    }
  });
}

export function marbleTexture(color: string, tileCm = 60) {
  return make(`marble:${color}:${tileCm}`, 1024, (g, s) => {
    const r = seeded(3);
    g.fillStyle = color;
    g.fillRect(0, 0, s, s);
    for (let k = 0; k < 18; k++) {
      g.strokeStyle = `rgba(120,115,110,${0.08 + r() * 0.18})`;
      g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath();
      let x = r() * s;
      let y = 0;
      g.moveTo(x, y);
      while (y < s) {
        x += (r() - 0.5) * 60;
        y += 20 + r() * 40;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    const n = Math.max(1, Math.round(120 / tileCm));
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      g.beginPath();
      g.moveTo((i * s) / n, 0);
      g.lineTo((i * s) / n, s);
      g.stroke();
      g.beginPath();
      g.moveTo(0, (i * s) / n);
      g.lineTo(s, (i * s) / n);
      g.stroke();
    }
  });
}

export function tileTexture(color: string, tileCm = 60) {
  return make(`tile:${color}:${tileCm}`, 512, (g, s) => {
    const r = seeded(5);
    const n = Math.max(1, Math.round(120 / tileCm));
    const t = s / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = shade(color, (r() - 0.5) * 0.05);
        g.fillRect(i * t, j * t, t, t);
      }
    g.strokeStyle = shade(color, -0.25);
    g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath();
      g.moveTo(i * t, 0);
      g.lineTo(i * t, s);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i * t);
      g.lineTo(s, i * t);
      g.stroke();
    }
  });
}

export function wallpaperTexture(color: string) {
  return make(`wallpaper:${color}`, 512, (g, s) => {
    g.fillStyle = shade(color, 0.32);
    g.fillRect(0, 0, s, s);
    const r = seeded(9);
    for (let k = 0; k < 60; k++) {
      g.save();
      g.translate(r() * s, r() * s);
      g.rotate(r() * Math.PI);
      g.fillStyle = shade(color, (r() - 0.5) * 0.2);
      g.beginPath();
      g.ellipse(0, 0, 10, 30, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  });
}

export function fabricTexture(color: string) {
  return make(`fabric:${color}`, 256, (g, s) => {
    g.fillStyle = color;
    g.fillRect(0, 0, s, s);
    const r = seeded(13);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      g.fillRect(r() * s, r() * s, 2, 2);
    }
  });
}

export function rugTexture(color: string) {
  return make(`rug:${color}`, 512, (g, s) => {
    g.fillStyle = color;
    g.fillRect(0, 0, s, s);
    g.strokeStyle = shade(color, -0.2);
    g.lineWidth = 14;
    g.strokeRect(30, 30, s - 60, s - 60);
    g.strokeStyle = shade(color, 0.15);
    g.lineWidth = 6;
    g.strokeRect(70, 70, s - 140, s - 140);
    const r = seeded(17);
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
      g.fillRect(r() * s, r() * s, 2, 2);
    }
  });
}

/** Material for a finish product on a surface. widthM/heightM set texture repeat. */
export function finishMaterial(finishType: string | undefined, material: string | undefined, color: string, widthM: number, heightM: number) {
  let map: THREE.Texture | null = null;
  let roughness = 0.9;
  let metalness = 0;
  const repeat = (tileM: number) => map && map.repeat.set(widthM / tileM, heightM / tileM);
  if (finishType === 'tile' || finishType === 'stone') {
    if (material === 'marble') {
      map = marbleTexture(color, 60);
      roughness = 0.25;
    } else {
      map = tileTexture(color, 60);
      roughness = 0.6;
    }
    repeat(1.2);
  } else if (finishType === 'wood' || finishType === 'laminate') {
    map = material === 'herringbone' ? herringboneTexture(color) : woodTexture(color);
    roughness = 0.55;
    repeat(1.2);
  } else if (finishType === 'wallpaper') {
    map = wallpaperTexture(color);
    repeat(0.8);
  } else if (finishType === 'panel') {
    roughness = 0.7;
  }
  const m = new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : color, map, roughness, metalness });
  return m;
}

export { shade };
