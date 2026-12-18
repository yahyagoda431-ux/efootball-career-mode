import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import confetti from 'canvas-confetti';
import { Play, RotateCcw, ArrowRight, Trophy, Move3d } from 'lucide-react';
import { Team } from '../types/game';
import { soundService } from '../services/sound';
import { CrestBadge } from './CrestBadge';

export type TrophyStyle = 'ucl' | 'premier' | 'chalice';

export interface TrophyCeremonyConfig {
  style: TrophyStyle;
  titleAr: string;
  titleEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  backdropImage?: string;
  accentColor?: string;
}

interface Props {
  config: TrophyCeremonyConfig;
  club: Team;
  seasonNumber: number;
  language: 'ar' | 'en';
  allowStyleSwitch?: boolean;
  onClose: () => void;
}

const DEFAULT_GAME_BACKDROP = '/assets/backgrounds/career_bg_orange.jpg';
const VIDEO_DURATION = 10.8;

const PREVIEW_STYLE_PRESETS: Record<
  TrophyStyle,
  { labelAr: string; labelEn: string; titleAr: string; titleEn: string; backdropImage: string }
> = {
  ucl: {
    labelAr: 'ذو الأذنين (الأبطال)',
    labelEn: 'UCL Big Ears',
    titleAr: 'دوري أبطال أوروبا',
    titleEn: 'UEFA Champions League',
    backdropImage: '/assets/aistudio/UEFA_Champions_League_24_27_Rebranding___Vasava_af1ff017.jpeg'
  },
  premier: {
    labelAr: 'التاج الذهبي (الدوري)',
    labelEn: 'Golden Crown Cup',
    titleAr: 'درع الدوري الممتاز',
    titleEn: 'Premier League Champions',
    backdropImage: '/assets/backgrounds/career_bg_orange.jpg'
  },
  chalice: {
    labelAr: 'الكأس الكلاسيكي',
    labelEn: 'Classic Chalice',
    titleAr: 'كأس البطولة الكبرى',
    titleEn: 'Championship Cup',
    backdropImage: '/assets/aistudio/UEL21_Background_5_b73163dc.jpeg'
  }
};

function detectSoftwareRenderer(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const r = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Mesa/i.test(r);
  } catch {
    return false;
  }
}

function createEngravedPlaqueTexture(
  line1: string,
  line2: string,
  line3: string,
  bgHex: string,
  textHex: string,
  borderHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(0.5, '#f8fafc');
  grad.addColorStop(1, bgHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 484, 228);

  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 28px "Chakra Petch", sans-serif';
  ctx.fillText(line1.slice(0, 26).toUpperCase(), 256, 72);

  ctx.font = '900 42px "Chakra Petch", sans-serif';
  ctx.fillText(line2.slice(0, 20).toUpperCase(), 256, 134);

  ctx.font = 'bold 24px "Chakra Petch", sans-serif';
  ctx.fillText(line3.slice(0, 28).toUpperCase(), 256, 194);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createRibbonStripTexture(
  label: string,
  baseColor: string,
  stripeColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  // Side accent trim
  ctx.fillStyle = stripeColor;
  ctx.fillRect(10, 0, 14, 512);
  ctx.fillRect(232, 0, 14, 512);

  // Repeated vertical title along ribbon
  ctx.save();
  ctx.translate(128, 256);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${label}  •  ${label}`, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCurvedRibbonMesh(
  points: THREE.Vector3[],
  width: number,
  material: THREE.Material
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const segments = 28;
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 0, 1));
    if (side.lengthSq() < 0.001) {
      side.set(1, 0, 0);
    }
    side.normalize().multiplyScalar(width * 0.5);

    positions.push(p.x - side.x, p.y - side.y, p.z - side.z);
    positions.push(p.x + side.x, p.y + side.y, p.z + side.z);

    uvs.push(0, t * 1.4);
    uvs.push(1, t * 1.4);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  return mesh;
}

function buildCompositeTrophy(
  style: TrophyStyle,
  club: Team,
  titleEn: string,
  seasonNumber: number
): { root: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  const clubPrimary = club.color || '#e11d48';
  const clubSecondary = club.secondaryColor || '#facc15';

  // Core metallic PBR materials
  const chromeSilverMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeaf0f6,
      metalness: 0.96,
      roughness: 0.13,
      envMapIntensity: 1.55
    })
  );

  const brushedSilverMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.24,
      envMapIntensity: 1.35
    })
  );

  const royalGoldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7c948,
      metalness: 0.95,
      roughness: 0.16,
      envMapIntensity: 1.6
    })
  );

  const obsidianMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0b0f19,
      metalness: 0.35,
      roughness: 0.28,
      envMapIntensity: 1.1
    })
  );

  const malachiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      metalness: 0.45,
      roughness: 0.22,
      envMapIntensity: 1.2
    })
  );

  const plaqueTex = track(
    createEngravedPlaqueTexture(
      titleEn,
      club.name,
      `CHAMPIONS • S${seasonNumber}`,
      '#cbd5e1',
      '#0f172a',
      '#ca8a04'
    )
  );
  const plaqueMat = track(
    new THREE.MeshStandardMaterial({
      map: plaqueTex,
      metalness: 0.72,
      roughness: 0.22,
      envMapIntensity: 1.1
    })
  );

  const crestBandTex = track(
    createEngravedPlaqueTexture(
      'CHAMPIONS',
      titleEn,
      club.shortName || club.name.slice(0, 3).toUpperCase(),
      '#e2e8f0',
      '#1e293b',
      '#eab308'
    )
  );
  const crestBandMat = track(
    new THREE.MeshStandardMaterial({
      map: crestBandTex,
      metalness: 0.85,
      roughness: 0.18,
      envMapIntensity: 1.35
    })
  );

  if (style === 'ucl') {
    // --- STYLE 1: UEFA CHAMPIONS "BIG EARS" SILVER TROPHY ---
    // 1. Stepped dark pedestal + silver collar
    const baseLower = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.18, 1.28, 0.22, 48)),
      obsidianMat
    );
    baseLower.position.y = 0.11;
    baseLower.castShadow = true;
    root.add(baseLower);

    const baseSilverRim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.06, 1.14, 0.11, 48)),
      chromeSilverMat
    );
    baseSilverRim.position.y = 0.27;
    baseSilverRim.castShadow = true;
    root.add(baseSilverRim);

    // 2. Sculpted Lathe Chalice Body (Big flared bowl + flared lip)
    const uclProfile = [
      new THREE.Vector2(0.0, 0.32),
      new THREE.Vector2(0.76, 0.32),
      new THREE.Vector2(0.56, 0.48),
      new THREE.Vector2(0.42, 0.72),
      new THREE.Vector2(0.52, 0.92),
      new THREE.Vector2(0.84, 1.48),
      new THREE.Vector2(1.02, 2.28),
      new THREE.Vector2(0.95, 2.66),
      new THREE.Vector2(0.78, 2.86),
      new THREE.Vector2(0.88, 3.04),
      new THREE.Vector2(0.96, 3.16),
      new THREE.Vector2(0.84, 3.16),
      new THREE.Vector2(0.76, 2.94),
      new THREE.Vector2(0.78, 2.15),
      new THREE.Vector2(0.0, 1.4)
    ];
    const cupMesh = new THREE.Mesh(
      track(new THREE.LatheGeometry(uclProfile, 56)),
      chromeSilverMat
    );
    cupMesh.castShadow = true;
    root.add(cupMesh);

    // 3. Engraved front collar + medallion emblem
    const bandMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.97, 0.94, 0.36, 48, 1, true, -Math.PI * 0.35, Math.PI * 0.7)),
      crestBandMat
    );
    bandMesh.position.y = 2.18;
    root.add(bandMesh);

    const medallion = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 32)),
      royalGoldMat
    );
    medallion.rotation.x = Math.PI / 2;
    medallion.position.set(0, 2.55, 0.95);
    root.add(medallion);

    // 4. Two Iconic Oversized "Big Ears" Handles (left & right)
    [-1, 1].forEach(side => {
      const earCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.48, 0.96, 0),
        new THREE.Vector3(side * 1.18, 1.52, 0),
        new THREE.Vector3(side * 1.42, 2.55, 0),
        new THREE.Vector3(side * 1.32, 3.55, 0),
        new THREE.Vector3(side * 0.92, 3.92, 0),
        new THREE.Vector3(side * 0.56, 3.74, 0),
        new THREE.Vector3(side * 0.58, 3.36, 0),
        new THREE.Vector3(side * 0.84, 3.12, 0)
      ]);
      const earGeo = track(new THREE.TubeGeometry(earCurve, 56, 0.085, 16, false));
      const earMesh = new THREE.Mesh(earGeo, chromeSilverMat);
      earMesh.castShadow = true;
      root.add(earMesh);

      // Inner decorative inner curl strap
      const innerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.82, 3.04, 0),
        new THREE.Vector3(side * 1.06, 3.32, 0),
        new THREE.Vector3(side * 0.94, 3.66, 0),
        new THREE.Vector3(side * 0.66, 3.62, 0)
      ]);
      const innerGeo = track(new THREE.TubeGeometry(innerCurve, 28, 0.05, 12, false));
      const innerMesh = new THREE.Mesh(innerGeo, brushedSilverMat);
      root.add(innerMesh);
    });

    // 5. Front Club Plaque on pedestal
    const plaque = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.12, 0.24, 0.06)),
      plaqueMat
    );
    plaque.position.set(0, 0.14, 1.24);
    root.add(plaque);
  } else if (style === 'premier') {
    // --- STYLE 2: GOLDEN CROWN & DUAL RIBBONS LEAGUE CUP (Premier League style) ---
    // 1. Tall black marble tiered plinth
    const plinth = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.92, 0.48, 1.92)),
      obsidianMat
    );
    plinth.position.y = 0.24;
    plinth.castShadow = true;
    root.add(plinth);

    const plaque = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.36, 0.34, 0.05)),
      plaqueMat
    );
    plaque.position.set(0, 0.25, 0.97);
    root.add(plaque);

    // 2. Malachite & Silver pedestal collar
    const malachiteCollar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.74, 0.88, 0.22, 48)),
      malachiteMat
    );
    malachiteCollar.position.y = 0.59;
    root.add(malachiteCollar);

    const neckCollar = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.68, 0.06, 16, 48)),
      chromeSilverMat
    );
    neckCollar.rotation.x = Math.PI / 2;
    neckCollar.position.y = 0.71;
    root.add(neckCollar);

    // 3. Flared Silver Vase Body
    const premierProfile = [
      new THREE.Vector2(0.0, 0.71),
      new THREE.Vector2(0.66, 0.71),
      new THREE.Vector2(0.32, 0.96),
      new THREE.Vector2(0.46, 1.38),
      new THREE.Vector2(0.68, 2.15),
      new THREE.Vector2(0.72, 2.75),
      new THREE.Vector2(0.48, 2.94),
      new THREE.Vector2(0.44, 3.22),
      new THREE.Vector2(0.58, 3.34),
      new THREE.Vector2(0.0, 3.34)
    ];
    const vaseBody = new THREE.Mesh(
      track(new THREE.LatheGeometry(premierProfile, 56)),
      chromeSilverMat
    );
    vaseBody.castShadow = true;
    root.add(vaseBody);

    // Engraved center banner on the silver body
    const frontCrest = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.71, 0.67, 0.56, 48, 1, true, -Math.PI * 0.32, Math.PI * 0.64)),
      crestBandMat
    );
    frontCrest.position.y = 2.34;
    root.add(frontCrest);

    // 4. Side Silver Struts & Golden Lion Finials
    [-1, 1].forEach(side => {
      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.36, 0.98, 0),
        new THREE.Vector3(side * 0.96, 1.65, 0),
        new THREE.Vector3(side * 1.02, 2.86, 0),
        new THREE.Vector3(side * 0.52, 3.04, 0)
      ]);
      const strut = new THREE.Mesh(
        track(new THREE.TubeGeometry(strutCurve, 32, 0.055, 12, false)),
        brushedSilverMat
      );
      strut.castShadow = true;
      root.add(strut);

      // Golden shoulder lion crest sculpture
      const lionBody = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.28, 0.18, 0.14)),
        royalGoldMat
      );
      lionBody.position.set(side * 0.88, 2.98, 0);
      root.add(lionBody);

      const lionHead = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.11, 16, 16)),
        royalGoldMat
      );
      lionHead.position.set(side * 0.78, 3.12, 0);
      root.add(lionHead);
    });

    // 5. Ornate Multi-Pointed Golden Crown on Top
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 3.34;
    const crownRing = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.56, 0.48, 0.22, 36)),
      royalGoldMat
    );
    crownRing.position.y = 0.11;
    crownGroup.add(crownRing);

    const pointCount = 8;
    for (let i = 0; i < pointCount; i++) {
      const angle = (i / pointCount) * Math.PI * 2;
      const px = Math.cos(angle) * 0.52;
      const pz = Math.sin(angle) * 0.52;

      const spike = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.16, 0.54, 4)),
        royalGoldMat
      );
      spike.position.set(px, 0.44, pz);
      spike.rotation.y = -angle;
      spike.rotation.z = -0.14;
      crownGroup.add(spike);

      const pearl = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.065, 16, 16)),
        royalGoldMat
      );
      pearl.position.set(Math.cos(angle) * 0.57, 0.72, Math.sin(angle) * 0.57);
      crownGroup.add(pearl);
    }
    root.add(crownGroup);

    // 6. Dual Flowing Champion Ribbons Hanging on Left & Right
    const ribbonTex = track(createRibbonStripTexture(club.shortName || 'CHAMPION', clubPrimary, clubSecondary));
    const ribbonMat = track(
      new THREE.MeshStandardMaterial({
        map: ribbonTex,
        roughness: 0.42,
        metalness: 0.15,
        side: THREE.DoubleSide
      })
    );
    [-1, 1].forEach(side => {
      const ribbonPts = [
        new THREE.Vector3(side * 0.96, 2.94, 0.08),
        new THREE.Vector3(side * 1.12, 2.32, 0.22),
        new THREE.Vector3(side * 1.06, 1.56, 0.14),
        new THREE.Vector3(side * 1.16, 0.88, 0.24),
        new THREE.Vector3(side * 1.24, 0.42, 0.3)
      ];
      const ribbonMesh = buildCurvedRibbonMesh(ribbonPts, 0.34, ribbonMat);
      disposables.push(ribbonMesh.geometry);
      root.add(ribbonMesh);
    });
  } else {
    // --- STYLE 3: CLASSIC LA LIGA / DOMESTIC CHALICE WITH ANGULAR HANDLES & DUAL RIBBONS ---
    // 1. Multi-tier black marble circular base with metallic octagonal plaques
    const base1 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.22, 1.32, 0.2, 48)),
      obsidianMat
    );
    base1.position.y = 0.1;
    base1.castShadow = true;
    root.add(base1);

    const base2 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.06, 1.12, 0.34, 48)),
      obsidianMat
    );
    base2.position.y = 0.37;
    base2.castShadow = true;
    root.add(base2);

    // 5 small silver octagonal shields around the lower cylinder
    for (let i = -2; i <= 2; i++) {
      const angle = i * 0.45;
      const shield = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 6)),
        brushedSilverMat
      );
      shield.rotation.x = Math.PI / 2;
      shield.rotation.z = angle;
      shield.position.set(Math.sin(angle) * 1.09, 0.36, Math.cos(angle) * 1.09);
      root.add(shield);
    }

    const frontPlaque = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.95, 0.18, 0.04)),
      plaqueMat
    );
    frontPlaque.position.set(0, 0.12, 1.27);
    root.add(frontPlaque);

    // 2. Slender beaded stem + wide silver chalice bowl
    const chaliceProfile = [
      new THREE.Vector2(0.0, 0.54),
      new THREE.Vector2(0.74, 0.54),
      new THREE.Vector2(0.36, 0.72),
      new THREE.Vector2(0.28, 1.24),
      new THREE.Vector2(0.38, 1.36),
      new THREE.Vector2(0.28, 1.48),
      new THREE.Vector2(0.68, 2.02),
      new THREE.Vector2(0.94, 2.75),
      new THREE.Vector2(0.98, 3.24),
      new THREE.Vector2(0.86, 3.24),
      new THREE.Vector2(0.8, 2.75),
      new THREE.Vector2(0.0, 1.8)
    ];
    const chaliceBowl = new THREE.Mesh(
      track(new THREE.LatheGeometry(chaliceProfile, 56)),
      chromeSilverMat
    );
    chaliceBowl.castShadow = true;
    root.add(chaliceBowl);

    // Golden decorative waist rings
    [0.72, 1.36, 3.21].forEach((ry, idx) => {
      const rRadius = idx === 0 ? 0.38 : idx === 1 ? 0.39 : 0.95;
      const ring = new THREE.Mesh(
        track(new THREE.TorusGeometry(rRadius, 0.045, 16, 48)),
        royalGoldMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      root.add(ring);
    });

    // Engraved chalice belt
    const chaliceCrest = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.95, 0.89, 0.42, 48, 1, true, -Math.PI * 0.36, Math.PI * 0.72)),
      crestBandMat
    );
    chaliceCrest.position.y = 2.66;
    root.add(chaliceCrest);

    // 3. Tall Angular Twin Handles
    [-1, 1].forEach(side => {
      const angularCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.42, 1.32, 0),
        new THREE.Vector3(side * 1.15, 1.72, 0),
        new THREE.Vector3(side * 1.46, 2.84, 0),
        new THREE.Vector3(side * 1.56, 3.42, 0),
        new THREE.Vector3(side * 0.94, 3.24, 0)
      ]);
      const hGeo = track(new THREE.TubeGeometry(angularCurve, 44, 0.075, 12, false));
      const hMesh = new THREE.Mesh(hGeo, chromeSilverMat);
      hMesh.castShadow = true;
      root.add(hMesh);
    });

    // 4. Sweeping Club-Color + Gold Ribbons
    const ribbonTexA = track(createRibbonStripTexture(club.shortName || 'CHAMPION', clubPrimary, '#ffffff'));
    const ribbonMatA = track(
      new THREE.MeshStandardMaterial({
        map: ribbonTexA,
        roughness: 0.4,
        metalness: 0.14,
        side: THREE.DoubleSide
      })
    );
    const ribbonTexB = track(createRibbonStripTexture('LEAGUE', clubSecondary, '#0f172a'));
    const ribbonMatB = track(
      new THREE.MeshStandardMaterial({
        map: ribbonTexB,
        roughness: 0.4,
        metalness: 0.14,
        side: THREE.DoubleSide
      })
    );

    const leftRib = buildCurvedRibbonMesh(
      [
        new THREE.Vector3(-1.32, 3.26, 0.06),
        new THREE.Vector3(-1.24, 2.4, 0.24),
        new THREE.Vector3(-1.42, 1.5, 0.32),
        new THREE.Vector3(-1.82, 0.74, 0.42)
      ],
      0.22,
      ribbonMatA
    );
    disposables.push(leftRib.geometry);
    root.add(leftRib);

    const rightRib = buildCurvedRibbonMesh(
      [
        new THREE.Vector3(1.18, 3.26, 0.08),
        new THREE.Vector3(0.95, 2.35, 0.35),
        new THREE.Vector3(0.45, 1.56, 0.48),
        new THREE.Vector3(-0.18, 0.94, 0.56)
      ],
      0.22,
      ribbonMatB
    );
    disposables.push(rightRib.geometry);
    root.add(rightRib);
  }

  return { root, disposables };
}

export const TrophyCeremony3D: React.FC<Props> = ({
  config,
  club,
  seasonNumber,
  language,
  allowStyleSwitch = false,
  onClose
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const replayTriggerRef = useRef<(() => void) | null>(null);
  const [videoTime, setVideoTime] = useState(0);
  const [userInteracting, setUserInteracting] = useState(false);
  const [previewStyle, setPreviewStyle] = useState<TrophyStyle>(config.style);

  useEffect(() => {
    setPreviewStyle(config.style);
  }, [config.style]);

  const activeStyle: TrophyStyle = allowStyleSwitch ? previewStyle : config.style;
  const activePreset = PREVIEW_STYLE_PRESETS[activeStyle];
  const activeTitleAr = allowStyleSwitch ? activePreset.titleAr : config.titleAr;
  const activeTitleEn = allowStyleSwitch ? activePreset.titleEn : config.titleEn;
  const backdropSrc = allowStyleSwitch
    ? activePreset.backdropImage
    : config.backdropImage || DEFAULT_GAME_BACKDROP;
  const videoProgress = Math.min(1, videoTime / VIDEO_DURATION);
  const isDirectorCutFinished = videoTime >= VIDEO_DURATION;

  useEffect(() => {
    soundService.playSuccess();
    confetti({
      particleCount: 110,
      spread: 85,
      origin: { y: 0.65 }
    });
    const t2 = window.setTimeout(() => {
      confetti({ particleCount: 70, angle: 60, spread: 60, origin: { x: 0.08, y: 0.7 } });
      confetti({ particleCount: 70, angle: 120, spread: 60, origin: { x: 0.92, y: 0.7 } });
    }, 550);
    return () => window.clearTimeout(t2);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareRenderer();
    const width = Math.max(container.clientWidth, window.innerWidth);
    const height = Math.max(container.clientHeight, window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0.4, 0.8, 4.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 3.1;
    controls.maxDistance = 9.2;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.set(0, 1.85, 0);

    // Stage lighting
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x0f172a, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1c9, 2.4);
    keyLight.position.set(4.5, 7.5, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.65);
    rimLight.position.set(-4.8, 5.2, -4.5);
    scene.add(rimLight);

    const clubAccentColor = new THREE.Color(club.color || '#eab308');
    const clubSpotLight = new THREE.PointLight(clubAccentColor, 5.5, 12, 2);
    clubSpotLight.position.set(2.4, 2.2, 2.6);
    scene.add(clubSpotLight);

    const warmUnderLight = new THREE.PointLight(0xfacc15, 4.0, 10, 2);
    warmUnderLight.position.set(-2.2, 1.1, 2.4);
    scene.add(warmUnderLight);

    // Championship Podium Pedestal
    const podiumGroup = new THREE.Group();
    const podiumMat = new THREE.MeshStandardMaterial({
      color: 0x0a1020,
      metalness: 0.72,
      roughness: 0.26,
      envMapIntensity: 1.25
    });
    const podiumTrimMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.94,
      roughness: 0.18,
      emissive: 0x78350f,
      emissiveIntensity: 0.35
    });

    const podiumTop = new THREE.Mesh(
      new THREE.CylinderGeometry(2.05, 2.25, 0.34, 64),
      podiumMat
    );
    podiumTop.position.y = -0.17;
    podiumTop.receiveShadow = true;
    podiumGroup.add(podiumTop);

    const podiumRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.06, 0.04, 16, 64),
      podiumTrimMat
    );
    podiumRing.rotation.x = Math.PI / 2;
    podiumRing.position.y = 0.01;
    podiumGroup.add(podiumRing);

    const contactShadowTex = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false
    });
    const contactShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      contactShadowMat
    );
    contactShadowPlane.rotation.x = -Math.PI / 2;
    contactShadowPlane.position.y = 0.008;
    podiumGroup.add(contactShadowPlane);
    scene.add(podiumGroup);

    // Composite 3D Trophy
    const { root: trophyGroup, disposables: trophyDisposables } = buildCompositeTrophy(
      activeStyle,
      club,
      activeTitleEn,
      seasonNumber
    );
    scene.add(trophyGroup);

    // 3D Golden + Club-Color Confetti Fountain (InstancedMesh)
    const CONFETTI_COUNT = isSoftwareGl ? 65 : 130;
    const confettiGeo = new THREE.PlaneGeometry(0.085, 0.048);
    const confettiMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.65,
      roughness: 0.25,
      side: THREE.DoubleSide
    });
    const confettiInstanced = new THREE.InstancedMesh(confettiGeo, confettiMat, CONFETTI_COUNT);
    confettiInstanced.frustumCulled = false;

    const palette = [
      new THREE.Color('#facc15'),
      new THREE.Color('#fde047'),
      new THREE.Color(club.color || '#38bdf8'),
      new THREE.Color(club.secondaryColor || '#ffffff')
    ];

    interface ParticleData {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      rz: number;
      drx: number;
      dry: number;
    }
    const particles: ParticleData[] = [];
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      confettiInstanced.setColorAt(i, palette[i % palette.length]);
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.7 + Math.random() * 2.5;
      particles.push({
        x: Math.cos(angle) * radius,
        y: Math.random() * 5.2 + 0.3,
        z: Math.sin(angle) * radius,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(0.35 + Math.random() * 0.55),
        vz: (Math.random() - 0.5) * 0.25,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        drx: (Math.random() - 0.5) * 4.5,
        dry: (Math.random() - 0.5) * 4.5
      });
    }
    if (confettiInstanced.instanceColor) {
      confettiInstanced.instanceColor.needsUpdate = true;
    }
    scene.add(confettiInstanced);

    const dummy = new THREE.Object3D();
    let directorActive = true;
    let videoElapsed = 0;
    let uiTimer = 0;
    const camTargetPos = new THREE.Vector3();
    const lookTargetPos = new THREE.Vector3();

    const onControlStart = () => {
      directorActive = false;
      setUserInteracting(true);
    };
    controls.addEventListener('start', onControlStart);

    replayTriggerRef.current = () => {
      videoElapsed = 0;
      directorActive = true;
      setUserInteracting(false);
      setVideoTime(0);
      trophyGroup.rotation.y = 0;
      camera.position.set(0.35, 0.75, 4.1);
      controls.target.set(0, 0.55, 0);
      controls.update();
    };

    const handleResize = () => {
      const w = Math.max(container.clientWidth, window.innerWidth);
      const h = Math.max(container.clientHeight, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let disposed = false;

    const afterDraw = (fn: () => void) => {
      if (isSoftwareGl) {
        const gl = renderer.getContext();
        gl.finish();
        setTimeout(() => requestAnimationFrame(fn), 48);
      } else {
        rafId = requestAnimationFrame(fn);
      }
    };

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      videoElapsed += delta;
      uiTimer += delta;
      if (uiTimer >= 0.12) {
        uiTimer = 0;
        setVideoTime(Math.min(videoElapsed, VIDEO_DURATION));
      }

      // Smooth trophy pedestal entrance & heroic rotation
      const entrance = Math.min(1, videoElapsed / 1.15);
      const easeOut = 1 - Math.pow(1 - entrance, 3);
      trophyGroup.position.y = THREE.MathUtils.lerp(-1.2, 0, easeOut);
      trophyGroup.scale.setScalar(THREE.MathUtils.lerp(0.84, 1, easeOut));

      if (directorActive) {
        if (videoElapsed < 2.6) {
          // Act I: Dramatic pedestal & nameplate reveal rising upward
          const p = videoElapsed / 2.6;
          camTargetPos.set(
            THREE.MathUtils.lerp(0.35, -1.65, p),
            THREE.MathUtils.lerp(0.75, 2.05, p),
            THREE.MathUtils.lerp(3.9, 4.5, p)
          );
          lookTargetPos.set(0, THREE.MathUtils.lerp(0.6, 1.85, p), 0);
          trophyGroup.rotation.y += delta * 0.42;
        } else if (videoElapsed < 6.0) {
          // Act II: Wide cinematic 240-degree orbit around trophy
          const p = (videoElapsed - 2.6) / 3.4;
          const angle = THREE.MathUtils.lerp(-0.42, Math.PI * 1.45, p);
          const radius = THREE.MathUtils.lerp(4.6, 5.2, Math.sin(p * Math.PI));
          camTargetPos.set(
            Math.sin(angle) * radius,
            THREE.MathUtils.lerp(2.05, 3.05, p),
            Math.cos(angle) * radius
          );
          lookTargetPos.set(0, 1.92, 0);
          trophyGroup.rotation.y += delta * 0.55;
        } else if (videoElapsed < 8.4) {
          // Act III: Close-up crown / handles hero sweep
          const p = (videoElapsed - 6.0) / 2.4;
          const angle = THREE.MathUtils.lerp(0.55, -0.38, p);
          camTargetPos.set(
            Math.sin(angle) * 3.55,
            THREE.MathUtils.lerp(3.15, 2.45, p),
            Math.cos(angle) * 3.55
          );
          lookTargetPos.set(0, THREE.MathUtils.lerp(2.55, 2.05, p), 0);
          trophyGroup.rotation.y += delta * 0.48;
        } else if (videoElapsed < VIDEO_DURATION) {
          // Act IV: Pull back to center champion hero framing
          const p = (videoElapsed - 8.4) / (VIDEO_DURATION - 8.4);
          const smooth = p * p * (3 - 2 * p);
          camTargetPos.set(
            THREE.MathUtils.lerp(-0.9, 0, smooth),
            THREE.MathUtils.lerp(2.45, 2.22, smooth),
            THREE.MathUtils.lerp(4.1, 6.25, smooth)
          );
          lookTargetPos.set(0, 1.9, 0);
          trophyGroup.rotation.y = THREE.MathUtils.damp(
            trophyGroup.rotation.y,
            Math.round(trophyGroup.rotation.y / (Math.PI * 2)) * Math.PI * 2,
            2.4,
            delta
          );
        } else {
          // Continuous gentle hero presentation after director cut
          const post = videoElapsed - VIDEO_DURATION;
          camTargetPos.set(
            Math.sin(post * 0.38) * 1.65,
            2.18 + Math.sin(post * 0.55) * 0.18,
            6.15
          );
          lookTargetPos.set(0, 1.88, 0);
          trophyGroup.rotation.y += delta * 0.34;
        }

        camera.position.x = THREE.MathUtils.damp(camera.position.x, camTargetPos.x, 4.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camTargetPos.y, 4.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camTargetPos.z, 4.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, lookTargetPos.x, 5.2, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, lookTargetPos.y, 5.2, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, lookTargetPos.z, 5.2, delta);
      } else {
        trophyGroup.rotation.y += delta * 0.22;
      }

      // Sweep stadium lights gently
      clubSpotLight.position.x = Math.cos(videoElapsed * 0.85) * 2.8;
      clubSpotLight.position.z = Math.sin(videoElapsed * 0.85) * 2.8;

      // Update 3D confetti particles
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const pt = particles[i];
        pt.x += pt.vx * delta + Math.sin(videoElapsed * 1.8 + i) * 0.16 * delta;
        pt.y += pt.vy * delta;
        pt.z += pt.vz * delta + Math.cos(videoElapsed * 1.6 + i) * 0.16 * delta;
        pt.rx += pt.drx * delta;
        pt.ry += pt.dry * delta;

        if (pt.y < -0.1) {
          const angle = Math.random() * Math.PI * 2;
          const rad = 0.6 + Math.random() * 2.4;
          pt.x = Math.cos(angle) * rad;
          pt.y = 4.6 + Math.random() * 1.4;
          pt.z = Math.sin(angle) * rad;
        }

        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.rotation.set(pt.rx, pt.ry, pt.rz);
        dummy.updateMatrix();
        confettiInstanced.setMatrixAt(i, dummy.matrix);
      }
      confettiInstanced.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      envTarget.dispose();

      podiumTop.geometry.dispose();
      podiumMat.dispose();
      podiumRing.geometry.dispose();
      podiumTrimMat.dispose();
      contactShadowPlane.geometry.dispose();
      contactShadowTex.dispose();
      contactShadowMat.dispose();
      confettiGeo.dispose();
      confettiMat.dispose();
      confettiInstanced.dispose();

      trophyDisposables.forEach(item => item.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [activeStyle, activeTitleEn, club, seasonNumber]);

  const handleReplayVideo = () => {
    soundService.playClick();
    replayTriggerRef.current?.();
    confetti({ particleCount: 95, spread: 80, origin: { y: 0.65 } });
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#040814] select-none overflow-hidden font-['Readex_Pro',sans-serif]">
      {/* Game Backdrop Image with subtle cinematic motion (outside WebGL canvas) */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src={backdropSrc}
          alt={config.titleEn}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-55 transition-transform duration-[10000ms] ease-out"
          style={{
            transform: isDirectorCutFinished ? 'scale(1.08)' : 'scale(1.02)'
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(250, 204, 21, 0.14) 0%, rgba(5, 11, 28, 0.68) 54%, rgba(3, 7, 18, 0.94) 100%)'
          }}
        />
      </div>

      {/* Isolated Three.js WebGL Mount (never blurred, zero children) */}
      <div ref={mountRef} className="absolute inset-0 z-[2] cursor-grab active:cursor-grabbing" />

      {/* Top Championship Broadcast Banner (no backdrop-blur over WebGL) */}
      <div className="absolute top-3 inset-x-3 sm:top-5 sm:inset-x-6 z-10 pointer-events-none flex items-start justify-between gap-3">
        <div className="bg-[#050b1c]/90 border border-amber-400/40 rounded-2xl px-4 py-2.5 shadow-2xl flex items-center gap-3 pointer-events-auto">
          <CrestBadge
            value={club.badge}
            alt={club.name}
            className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 drop-shadow-lg"
            emojiClassName="text-2xl"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>
                {language === 'ar'
                  ? `بطل الموسم ${seasonNumber}`
                  : `SEASON ${seasonNumber} CHAMPIONS`}
              </span>
            </div>
            <h2 className="text-sm sm:text-lg font-black text-white truncate font-['Chakra_Petch',sans-serif]">
              {language === 'ar' ? activeTitleAr : activeTitleEn}
            </h2>
            <p className="text-[11px] font-bold text-slate-300 truncate">
              {language === 'ar' ? club.nameAr : club.name}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 bg-[#050b1c]/88 border border-slate-700/80 rounded-xl px-3 py-2 text-[11px] font-bold text-slate-300 shadow-lg">
          <Move3d className="w-4 h-4 text-cyan-300 shrink-0" />
          <span>
            {language === 'ar'
              ? 'اسحب لتدوير الكأس 360°'
              : 'Drag to orbit trophy 360°'}
          </span>
        </div>
      </div>

      {/* Bottom-Center Minimal Video Bar & Continue CTA (no backdrop-blur) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(94vw,640px)] bg-[#050b1c]/92 border border-amber-400/35 rounded-2xl px-4 py-3 shadow-[0_14px_45px_rgba(0,0,0,0.85)]">
        {/* Video Progress Strip */}
        <div className="flex items-center gap-3 mb-2.5">
          <span className="text-[10px] font-mono font-bold text-amber-300 shrink-0">
            {userInteracting
              ? language === 'ar'
                ? 'تحكم حر 3D'
                : '3D FREE CAM'
              : isDirectorCutFinished
              ? language === 'ar'
                ? 'عرض التتويج'
                : 'SHOWCASE'
              : language === 'ar'
              ? 'فيديو التتويج 3D'
              : '3D CEREMONY'}
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-[#d4ff00] to-cyan-400 transition-all duration-150"
              style={{ width: `${Math.round(videoProgress * 100)}%` }}
            />
          </div>
          <span className="text-[10px] font-mono text-slate-300 tabular-nums shrink-0">
            {Math.min(VIDEO_DURATION, videoTime).toFixed(0)}s / {VIDEO_DURATION.toFixed(0)}s
          </span>
        </div>

        {allowStyleSwitch && (
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            {(['ucl', 'premier', 'chalice'] as TrophyStyle[]).map(st => {
              const preset = PREVIEW_STYLE_PRESETS[st];
              const isSelected = activeStyle === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setPreviewStyle(st);
                    setVideoTime(0);
                    setUserInteracting(false);
                  }}
                  className={`flex-1 min-w-[110px] px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400 text-black border-amber-300'
                      : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border-slate-600/80'
                  }`}
                >
                  {language === 'ar' ? preset.labelAr : preset.labelEn}
                </button>
              );
            })}
          </div>
        )}

        {/* Action Row */}
        <div className="flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleReplayVideo}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isDirectorCutFinished || userInteracting ? (
              <Play className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>
              {language === 'ar' ? 'إعادة الفيديو 3D' : 'Replay 3D Video'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#d4ff00] to-[#a3e635] hover:brightness-110 text-black text-xs sm:text-sm font-black flex items-center gap-2 shadow-[0_6px_22px_rgba(212,255,0,0.35)] active:scale-95 transition-all cursor-pointer"
          >
            <span>
              {allowStyleSwitch
                ? language === 'ar'
                  ? 'إغلاق المعاينة'
                  : 'Close Preview'
                : language === 'ar'
                ? 'متابعة واستلام الكأس'
                : 'Continue'}
            </span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
};
