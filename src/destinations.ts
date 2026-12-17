import { box } from './materials'
import { PI, TAU } from './math'
import { piers, shore, sites, type Site } from './geography'

type Solid = (x: number, z: number, w: number, d: number, top: number, base?: number, roof?: boolean) => void
type Palm = (x: number, y: number, z: number, size?: number) => void
const steel = 0x384867,
  ink = 0x101932,
  ivory = 0xb6cedd,
  mint = 0x29fcd7,
  coral = 0xff405d,
  amber = 0xffaa43
const sides = [-1, 1]

function venue(site: Site, solid: Solid, palm: Palm) {
  const { x, z, kind } = site
  function part(
    a: number,
    y: number,
    b: number,
    w: number,
    h: number,
    d: number,
    color: number,
    mode = 0,
    roof = false,
  ) {
    box(x + a, y + h / 2, z + b, w, h, d, color, mode)
    solid(x + a, z + b, w, d, y + h, y, roof)
  }
  function ad(a: number, y: number, b: number, w: number, h: number, id: number, angle = 0) {
    box(x + a, y, z + b, w, h, 0.14, 0xffffff, 3, id, angle)
  }
  function tree(a: number, b: number) {
    palm(x + a, 0, z + b, 1.5)
    solid(x + a, z + b, 0.4, 0.4, 7)
  }
  if (kind === 'stadium') {
    // Compact pitch with alternating mowing stripes and painted lines.
    for (let i = -5; i <= 5; i++) box(x, 0.02, z + 5 * i, 36, 0.04, 5, i % 2 ? 0x197e59 : 0x219467)
    function line(a: number, b: number, w: number, d: number) {
      box(x + a, 0.055, z + b, w, 0.02, d, ivory)
    }
    line(0, 0, 32, 0.16)
    for (let i = 0; i < 32; i++) {
      const a = (i * TAU) / 32
      box(x + 5 * Math.sin(a), 0.06, z + 5 * Math.cos(a), 1, 0.02, 0.16, ivory, 0, 0, a)
    }
    for (const s of sides) {
      line(16 * s, 0, 0.16, 50)
      line(0, s * 25, 32, 0.16)
      line(0, s * 18, 16, 0.16)
      for (const t of sides) {
        line(8 * t, 21.5 * s, 0.16, 7)
        part(t * 3.6, 0, s * 25, 0.18, 2.5, 0.18, ivory)
        part(32 * t, 0, 32 * s, 2, 35, 2, steel)
        box(x + 32 * t, 35, z + 32 * s, 9, 4, 1, steel)
        for (let j = -2; j <= 2; j++) box(x + 32 * t + j * 1.7, 35, z + 32 * s, 1.4, 3.3, 1.2, 0xdfffff, 2)
      }
      part(0, 2.5, s * 25, 7.4, 0.18, 0.18, ivory)
      for (let i = 0; i < 10; i++) {
        const h = 1 + i * 1.28
        for (const t of sides) {
          part(s * (19 + i * 1.85), 0, t * 16, 1.85, h, 24, i % 4 === 2 ? ivory : 0xa62143)
          box(x + s * (19 + i * 1.85), h + 0.04, z + t * 16, 1.8, 0.08, 24, i % 4 === 2 ? ivory : coral)
          part(t * 11, 0, s * (29 + i), 13, h, 1, i % 4 === 2 ? ivory : 0x952447)
        }
      }
      ad(0, 14, s * 31.32, 14, 5, 16, s > 0 ? 0 : PI)
      part(0, 11, s * 31, 15, 6, 0.45, ink)
      ad(0, 14, s * 30.68, 14, 5, 16, s > 0 ? PI : 0)
    }
    // Oval floating canopy and illuminated inner rim.
    for (let i = 0; i < 48; i++) {
      const a = (i * TAU) / 48,
        u = Math.sin(a),
        v = Math.cos(a)
      const y = 19 + 2 * Math.cos(2 * a)
      box(x + 34 * u, y, z + 37 * v, 5.4, 1.1, 10, ivory, 0, 0, a, 0, 0.18)
      box(x + 29 * u, y + 0.7, z + 32 * v, 4.6, 0.55, 0.6, coral, 2, 0, a)
      for (const r of [-2.5, 2.5])
        solid(x + (34 + r) * u, z + (37 + r) * v, 5, 5, y + 0.55 - r * 0.18, y - 0.55 - r * 0.18)
      if (i % 3 === 1) part(37 * u, 0, 40 * v, 0.7, y, 0.7, steel)
    }
    return
  }
  if (kind === 'mall') {
    const accent = x > 0 ? mint : amber
    box(x, 0.025, z, 77, 0.05, 77, 0x506079)
    for (let k = -9; k <= 9; k++) {
      box(x + k * 4, 0.055, z, 0.055, 0.01, 76, steel)
      box(x, 0.055, z + k * 4, 76, 0.01, 0.055, steel)
    }
    for (const s of sides) {
      box(x + s * 8, 0.07, z, 0.12, 0.02, 74, accent, 2)
      // Two storeys of shops open toward a central skylight.
      part(s * 26, 8, 0, 24, 1, 74, steel, 0, true)
      part(s * 26, 18, 0, 26, 2, 76, ivory, 0, true)
      part(s * 37, 0, 0, 2, 18, 74, ink)
      part(0, 8, s * 31, 28, 1, 12, steel)
      part(0, 18, s * 31, 26, 2, 14, ivory)
      for (const t of sides) {
        part(t * 23, 0, s * 36, 28, 18, 2, steel)
        for (let i = 0; i < 7; i++)
          box(x + t * (11 + i * 4), 10, z + s * 37.1, 1, 16, 0.4, accent, i % 2 ? 0 : 2)
      }
      part(0, 10, s * 36, 18, 8, 2, ink)
      ad(0, 14, s * 37.2, 17, 6, x > 0 ? 8 : 24, s > 0 ? 0 : PI)
      box(x, 19, z + s * 38, 78, 0.65, 0.45, accent, 2)
      for (const y of [0, 9]) {
        for (let j = -2; j <= 2; j++) {
          const b = j * 13,
            id = (j + 2 + (s > 0 ? 4 : 0) + y) % 8
          box(x + s * 28, y + 7.86, z + b, 11, 0.16, 0.45, ivory, 2)
          part(s * 28, y, b - 6.5, 16, 8, 0.45, steel)
          part(s * 21, y, b + 2, 1.6, 1.1, 6, ink)
          box(x + s * 21, y + 1.12, z + b + 2, 1.8, 0.09, 6, accent, 2)
          ad(s * 20, y + 6, b, 11, 2.6, id, (-s * PI) / 2)
          for (let k = -2; k <= 2; k++)
            part(s * 34, y, b + k * 2, 2, 2 + Math.cos(k), 1.6, [coral, amber, mint][(id + k + 2) % 3])
        }
      }
      for (let i = 0; i < 20; i++) {
        const top = 0.45 * (i + 1),
          b = s * (5.5 + i)
        part(s * 11, 0, b, 5, top, 1, steel)
        box(x + s * 11, top - 0.08, z + b - s * 0.5, 4.9, 0.09, 0.08, accent, 2)
      }
      box(x + s * 14, 8.65, z, 0.25, 0.35, 50, accent, 2)
      tree(s * 6, 0)
    }
    for (let i = 0; i < 6; i++) box(x, 16 - i * 1.4, z, 10 - i, 0.25, 10 - i, accent, 2, 0, i * 0.3, 0, 0, 1)
    return
  }
  if (kind === 'market') {
    for (const s of sides) {
      for (const a of [-28, -10, 10, 28]) part(a, 0, s * 32, 0.5, 10, 0.5, steel)
      part(0, 9, s * 32, 57, 1, 1, coral)
      ad(0, 8, s * 32.7, 18, 4, 21, s > 0 ? 0 : PI)
    }
    for (const a of [-28, -10, 10, 28])
      for (let i = -3; i <= 3; i++) {
        const b = i * 9,
          id = (i + 3 + Math.abs(a)) % 8
        part(a, 0, b, 5, 1.2, 5, steel)
        for (const s of sides) part(a + s * 2, 1.2, b, 0.2, 3, 0.2, ink)
        part(a, 4, b, 8, 0.45, 7, id % 2 ? coral : amber)
        ad(a, 3, b + 3, 5, 1.5, id)
        for (let k = -2; k <= 2; k++) box(x + a + k, 1.5, z + b, 0.8, 0.65, 4, k % 2 ? amber : mint)
      }
    for (let b = -27; b <= 27; b += 9) {
      box(x, 8, z + b, 60, 0.09, 0.09, ink)
      for (let a = -28; a <= 28; a += 4)
        box(x + a, 7.4, z + b, 0.8, 1.2, 0.8, a % 8 ? amber : coral, 2, 0, 0, 0, 0, 1)
    }
    return
  }
  if (kind === 'wheel') {
    for (const s of sides) {
      box(x + 10 * s, 20, z, 2, 45, 2, ivory, 0, 0, 0, s * 0.46)
      part(20 * s, 0, 0, 6, 4, 9, steel)
    }
    for (let i = 0; i < 32; i++) {
      const a = (i * TAU) / 32,
        u = Math.cos(a),
        v = Math.sin(a)
      box(x + 34 * u, 41 + 34 * v, z, 1, 6.85, 1, mint, 2, 0, 0, a)
      if (i % 2 === 0) {
        box(x + 17 * u, 41 + 17 * v, z, 34, 0.4, 0.4, ivory, 0, 0, 0, a)
        part(34 * u, 37 + 34 * v, 0, 5, 4, 5, steel)
        box(x + 34 * u, 39 + 34 * v, z, 5.2, 1.7, 5.2, i % 4 ? amber : coral, 2)
      }
    }
    box(x, 41, z, 9, 6, 9, coral, 2, 0, 0, 0, PI / 2, 1)
  }
  for (const s of sides)
    for (const t of sides) {
      box(x + 21 * s, 0.04, z + 22 * t, 33, 0.08, 29, 0x154a40)
      for (let i = -2; i <= 2; i++) tree(21 * s + i * 6, 32 * t)
      if (kind === 'park') {
        tree(s * 32, t * 15)
        part(s * 12, 0, t * 17, 6, 0.52, 1, 0x905637)
      }
    }
  if (kind === 'park') {
    box(x, 0.09, z, 22, 0.16, 22, mint, 6, 0, 0, 0, 0, 1)
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      box(x + 5 * Math.sin(a), 5, z + 5 * Math.cos(a), 0.35, 10, 0.35, mint, 2, 0, a, 0, -0.38)
    }
    part(0, 0, 0, 4, 12, 4, steel)
    box(x, 15, z, 5, 5, 5, amber, 2, 0, 0.45, 0.75)
  }
}

export function buildDestinations(solid: Solid, palm: Palm) {
  for (const site of sites) venue(site, solid, palm)
  box(0, -0.52, shore - 1800, 6800, 1, 3600, 0x106198, 9)
  // Shallow slope from the promenade to wading depth.
  box(0, -0.68, shore - 4, 5200, 0.2, 8.2, 0xa99070, 0, 0, 0, 0, -0.139)
  box(0, 0.025, shore + 5, 5200, 0.05, 10, steel)
  for (let x = -990; x < 1000; x += 20) {
    palm(x, 0, shore + 4, 1.3)
    box(x, 0.08, shore + 0.5, 17, 0.08, 0.28, mint, 2)
  }
  for (const x of piers) {
    box(x, 0.16, shore - 39, 12, 0.32, 82, 0x795044)
    solid(x, shore - 39, 12, 82, 0.32)
    for (let j = 0; j < 8; j++)
      for (const s of sides) {
        const a = x + s * 5.6,
          b = shore - 8 - j * 10
        box(a, 1, b, 0.5, 3, 0.5, steel)
        box(a, 2.55, b, 0.58, 0.35, 0.58, amber, 2)
        solid(a, b, 0.5, 0.5, 2.5)
      }
  }
  // Container ships outside the playable boundary.
  for (let i = -3; i <= 3; i++) {
    const x = i * 350 + 50,
      z = -1090 - 90 * Math.cos(i * 4)
    box(x, 4, z, 132, 10, 27, ink)
    box(x, 8, z, 132, 0.7, 27.2, coral)
    box(x - 49, 17, z, 19, 17, 25, ivory)
    box(x - 49, 23, z, 20, 2, 26, amber, 2)
    for (let j = 0; j < 8; j++)
      for (let row = -1; row <= 1; row++) {
        const h = 5 + 4 * ((j + row + 4) % 3)
        box(
          x - 29 + j * 12,
          9 + h / 2,
          z + row * 8,
          11.7,
          h,
          7.6,
          [steel, 0xb53733, 0x247477][(j + row + 4) % 3],
          8,
        )
      }
  }
}
