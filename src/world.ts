import { shore, sites } from './geography'
import { buildDestinations } from './destinations'
import * as T from 'three'
import { box, finish } from './materials'
import { rng, PI, V, TAU } from './math'
export const names = ['Sudirman Central', 'Neon Blok', 'Kampung Vertikal', 'Kota Lama', 'Pelabuhan']
export function district(x: number, z: number) {
  return z < -620 ? 4 : x < -380 ? 3 : z > 350 ? 2 : x > 320 ? 1 : 0
}
export const start = new V(-14, 186, 12)
export const apartment = new V(-21, 186, 16)
export const limit = 1000
export class Block extends T.Box3 {
  constructor(
    public x: number,
    public z: number,
    public w: number,
    public d: number,
    public h: number,
    public base = 0,
    public roof = false,
  ) {
    super(new V(x - w / 2, base, z - d / 2), new V(x + w / 2, h, z + d / 2))
  }
  inside(x: number, z: number, r = 0) {
    return x > this.min.x - r && x < this.max.x + r && z > this.min.z - r && z < this.max.z + r
  }
}
const cells = new Map<number, Block[]>()
export const roofs: Block[] = [],
  patrols: Block[] = [],
  vents: V[] = [],
  obstacles: Block[] = []
export let spawn: Block, arena: Block, landmark: Block
function solid(x: number, z: number, w: number, d: number, h: number, base = 0, roof = false) {
  const b = new Block(x, z, w, d, h, base, roof)
  for (let i = Math.floor(b.min.x / 50); i <= Math.floor(b.max.x / 50); i++)
    for (let j = Math.floor(b.min.z / 50); j <= Math.floor(b.max.z / 50); j++) {
      const key = i * 512 + j
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key)!.push(b)
    }
  if (roof) roofs.push(b)
  else obstacles.push(b)
  return b
}
export function nearby(p: V, r: number) {
  const result = new Set<Block>()
  for (let i = Math.floor((p.x - r) / 50); i <= Math.floor((p.x + r) / 50); i++)
    for (let j = Math.floor((p.z - r) / 50); j <= Math.floor((p.z + r) / 50); j++) {
      const cell = cells.get(i * 512 + j)
      if (cell) for (const b of cell) result.add(b)
    }
  return result
}
const ray = new T.Ray(),
  hit = new V(),
  expanded = new T.Box3()
export function cast(o: V, dir: V, length: number, blocks: Set<Block>, margin = 0) {
  ray.set(o, dir)
  let target: Block | undefined
  for (const b of blocks) {
    expanded.copy(b).expandByScalar(margin)
    if (ray.intersectBox(expanded, hit)) {
      const d = hit.distanceTo(o)
      if (d < length) {
        length = d
        target = b
      }
    }
  }
  return { target, length, point: o.clone().addScaledVector(dir, length) }
}
const random = rng(2099),
  pick = (list: number[]) => list[Math.floor(random() * list.length)]
const blue = 0x44eaff,
  red = 0xff2037,
  gold = 0xff9a41,
  pink = 0xff3976,
  steel = 0x354769,
  dark = 0x131e38
const detail = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  col: number,
  k = 0,
  id = 0,
  ry = 0,
  rz = 0,
  rx = 0,
  shape = 0,
) => box(x, y, z, w, h, d, col, k, id, ry, rz, rx, shape, 260)
function palm(x: number, y: number, z: number, size = 1) {
  const h = size * (4.4 + random() * 2)
  detail(x, y + h / 2, z, 0.24, h, 0.28, 0x513a39, 0, 0, 0, 0, 0, 1)
  for (let i = 0; i < 9; i++) {
    const a = (i * TAU) / 9,
      l = size * (1.55 + random())
    const dx = Math.cos(a),
      dz = -Math.sin(a),
      slope = random() * 0.9 - 0.34
    detail(
      x + dx * l * 0.48,
      y + h + slope * 0.65,
      z + dz * l * 0.48,
      l,
      0.18,
      0.65 * size,
      pick([0x178477, 0x156c60, 0x136051]),
      0,
      0,
      a,
      slope * 0.6,
    )
    detail(
      x + dx * l * 1.04,
      y + h + slope * 1.2 - 0.34,
      z + dz * l * 1.04,
      0.56 * size,
      l * 0.75,
      0.52 * size,
      0x197568,
      0,
      0,
      a,
      -2.16,
      0,
      2,
    )
  }
}
function sign(x: number, y: number, z: number, w: number, h: number, id: number, ry = 0) {
  box(x, y, z, w, h, 0.23, 0xffffff, 3, id, ry, 0, 0, 0, 600)
}
function machine(x: number, y: number, z: number) {
  solid(x, z, 3.8, 2.4, y + 1.65, y)
  detail(x, y + 0.07, z, 4.6, 0.12, 3.3, 0x0b1323)
  detail(x, y + 0.8, z, 3.8, 1.58, 2.4, 0x475977)
  detail(x, y + 0.8, z + 1.22, 3.45, 1.36, 0.1, dark, 8)
  for (let i of [-1, 1]) {
    detail(x + i, y + 1.63, z, 1.48, 0.1, 1.48, 0x0c172c, 0, 0, 0, 0, 0, 1)
    for (let j = -2; j <= 2; j++) detail(x + i + 0.242 * j, y + 1.7, z, 0.05, 0.05, 1.11, steel)
  }
  vents.push(new V(x, y + 1.7, z))
}
function tower(x: number, z: number, w: number, d: number, h: number, hero = false) {
  const zone = district(x, z),
    b = solid(x, z, w, d, h, 0, true),
    id = Math.floor(random() * 511)
  const tall = h > 130,
    mega = h >= 300,
    res = zone === 2,
    ind = zone === 4
  const trim = pick(
    zone === 1
      ? [pink, blue, 0xa36eff]
      : zone === 3 || ind
        ? [gold, 0xffbc75]
        : [0x4c9fff, blue, 0x26c4cf, 0xff9358, 0x8970ff],
  )
  const col = pick(
    zone === 3
      ? [0x725972, 0x5c5356, 0x48516a]
      : res
        ? [0x49506a, 0x3c465e]
        : [0x202c49, 0x233555, 0x2d3e60, 0x192641, 0x374464],
  )
  const left = x - w / 2,
    front = z + d / 2,
    back = z - d / 2
  box(x, h / 2, z, w, h, d, col, 1, id)
  box(x, h - 0.41, z, w + 0.48, 0.7, d + 0.48, dark, 0)
  if (h > 40 || zone === 1) {
    box(x, h - 0.87, z, w + 0.53, 0.19, d + 0.53, trim, 2)
    box(left + 0.7, h + 1.5, back + 0.8, 0.14, 3, 0.14, steel)
    box(left + 0.7, h + 3.1, back + 0.8, 0.43, 0.48, 0.43, red, 5, id)
  }
  if (tall || mega) {
    const step = mega ? 29 : 51
    for (let y = step; y < h - 5; y += step) {
      box(x, y, z, w + 0.44, 1.6, d + 0.44, dark)
      if (id % 3 === 0 || mega) box(x, y + 0.86, z, w + 0.55, 0.22, d + 0.55, mega ? gold : trim, 2)
    }
    for (const s of [-1, 1]) {
      for (let a of [-1, 1]) box(x + s * (w / 2 - 0.61), h / 2 - 0.05, z + a * (d / 2 - 0.61), 2, h, 2, dark)
      if (id % 3 !== 0 || mega)
        for (let a of [-1, 1]) {
          box(
            x + s * (w / 2 - 0.79),
            h * 0.66,
            z + a * (d / 2 + 0.44),
            0.32,
            h * 0.65,
            0.17,
            mega ? gold : trim,
            2,
          )
          box(x + a * (w / 2 + 0.44), h * 0.7, z + s * (d / 2 - 0.88), 0.17, h * 0.59, 0.31, trim, 2)
        }
    }
    if (!hero && id % 2) sign(x, h - 14, front + 0.23, w * 0.68, 9, 8 + (id % 12))
  }
  if (tall && !mega && !hero && id % 4 === 0) {
    const a = w * 0.58,
      e = d * 0.61,
      y = h + 8 + (id % 14)
    solid(x, z, a, e, y, h, true)
    box(x, (h + y) / 2, z, a, y - h, e, col, 1, id + 3)
    box(x, y - 0.22, z, a + 0.36, 0.29, e + 0.36, trim, 2)
    for (let s of [-1, 1]) box(x + a * 0.42 * s, y + 3, z, 0.16, 6, 0.16, steel)
  }
  if (mega) {
    for (let j = 0; j < 3; j++) {
      let a = w * (0.78 - j * 0.22),
        e = d * (0.78 - j * 0.22),
        y = h + j * 13
      solid(x, z, a, e, y + 13, y, true)
      box(x, y + 6.5, z, a, 13, e, col, 1, id + j)
      box(x, y + 12.6, z, a + 0.49, 0.7, e + 0.49, gold, 2)
    }
    box(x, h + 52, z, 1.05, 29, 1.05, blue, 2)
    box(x, h + 67, z, 1.6, 1.5, 1.6, red, 5, id)
    for (let s of [-1, 1]) {
      box(x + s * w * 0.42, h + 10, z, 1, 39, 1, trim, 2)
      box(x + s * w * 0.42, h + 30, z, 1.4, 1.4, 1.4, red, 5, id)
    }
    if (z === -551) landmark = roofs.at(-1)!
  } else if (!hero) {
    if (random() < 0.66) {
      let a = w * 0.31,
        e = d * 0.34,
        top = h + 2.6 + random() * 4
      solid(x - w * 0.22, z - d * 0.18, a, e, top, h)
      box(x - w * 0.22, (top + h) / 2, z - d * 0.18, a, top - h, e, steel, 8, 0, 0, 0, 0, 0, 550)
      if (id % 3 === 1) box(x - w * 0.22, top + 4, z - d * 0.18, 0.17, 9, 0.17, dark)
    }
    if (res || id % 7 === 1) {
      solid(x + w * 0.28, z - d * 0.3, 2.7, 2.7, h + 4, h)
      detail(x + w * 0.28, h + 2, z - d * 0.3, 3, 4, 3, res ? 0xb85c34 : 0x516080, 0, 0, 0, 0, 0, 1)
      for (let a of [1, 3.5])
        detail(x + w * 0.28, h + a, z - d * 0.3, 3.14, 0.18, 3.14, dark, 0, 0, 0, 0, 0, 1)
      detail(x + w * 0.27, h + 2, z, 2.34, 0.4, 2.34, 0x99a3b2, 0, 0, 0, -0.8, 0, 1)
    } else if (id % 3 === 0) machine(x + w * 0.28, h, z - d * 0.25)
    else if (id % 3 === 1) {
      detail(x + w * 0.24, h + 0.59, z - d * 0.27, 6, 0.22, 4, 0x1d385e, 8, 0, 0, 0, 0.24)
    }
    if (id % 5 === 0 || (res && id % 2 === 0)) palm(x + w * 0.32, h, z + d * 0.33, 0.8)
    if (tall && id % 4 === 1) box(x, h + 0.035, z, 14, 0.06, 14, steel, 7)
  }
  if (res || zone === 3 || id % 6 === 0) {
    for (let y = 5; y < h - 1; y += res ? 4.3 : 8) {
      box(x, y, z, w + 0.7, 0.43, d + 1, zone === 3 ? 0x99827b : steel, 0, 0, 0, 0, 0, 0, 400)
      if (res) detail(x, y + 0.55, front + 0.46, w, 0.7, 0.14, 0x28384a)
    }
  }
  if ((zone === 1 || id % 5 === 0) && !hero) {
    sign(left - 0.18, h * 0.62, z, d * 0.62, Math.min(h * 0.59, 30), 8 + (id % 20), -PI / 2)
    if (h > 25) sign(x, h * 0.53, front + 0.25, w * 0.8, Math.min(h * 0.48, 34), 8 + (id % 16))
  }
  // Shop fronts face the street on either side of each block.
  for (const s of [-1, 1]) {
    let Z = z + (s * d) / 2,
      X = x + (s * w) / 2
    if (Math.abs(Z - Math.round(Z / 100) * 100) < 19) {
      sign(x, 3.8, Z + s * 0.19, Math.min(16, w * 0.8), 2.1, id % 8, s < 0 ? PI : 0)
      detail(x, 2.58, Z + s * 0.6, w * 0.82, 0.17, 1.72, trim)
      for (let j = -3; j <= 3; j++)
        detail(x + j * 1.6, 1.23, Z + s * 0.11, 1.43, 2.4, 0.15, j % 3 ? 0x6a6275 : 0xb27451, 2)
    }
    if (Math.abs(X - Math.round(X / 100) * 100) < 19) {
      sign(X + s * 0.25, 4.55, z, Math.min(d * 0.75, 14), 2.4, (id + 3) % 8, (s * PI) / 2)
      detail(X + s * 0.55, 3.1, z, 1.6, 0.21, d * 0.8, trim)
    }
  }
  if (!hero && !mega && w > 22 && d > 21 && id % 2 === 0) patrols.push(b)
  return b
}
export function buildCity() {
  box(0, -0.21, (2600 + shore) / 2, 5200, 0.42, 2600 - shore, 0x11223c, 4)
  for (let i = -10; i < 10; i++)
    for (let j = -7; j < 10; j++) {
      const X = i * 100,
        Z = j * 100,
        cx = X + 50,
        cz = Z + 50,
        zone = district(cx, cz)
      if (sites.some((site) => site.x === cx && site.z === cz)) {
        // Leave the street furniture and sidewalk patrol around the venue.
      } else if (i === -1 && j === 0) {
        spawn = tower(-29, 28, 36, 36, 186, true)
        tower(-71, 28, 34, 32, 115)
        tower(-68, 70, 37, 35, 251)
        tower(-28, 71, 32, 34, 89)
      } else if (i === -1 && j === -1) {
        arena = tower(-36, -35, 37, 43, 179, true)
        patrols.unshift(arena)
        tower(-73, -32, 29, 34, 108)
        tower(-72, -73, 34, 30, 242)
        tower(-29, -77, 35, 23, 82)
      } else if (i === 0 && j === -6) tower(68, -551, 57, 60, 313)
      else if (i === 1 && j === -2) {
        // Civic plaza and golden flame
        for (let a = 0; a < 5; a++) {
          const w = 42 - a * 6
          box(cx, a * 1.2 + 0.6, cz, w, 1.2, w, steel)
          solid(cx, cz, w, w, 1.2 * (a + 1))
        }
        box(cx, 68, cz, 9, 130, 9, 0x92aec4)
        solid(cx, cz, 9, 9, 133)
        box(cx, 133, cz, 21, 3, 21, gold, 2)
        solid(cx, cz, 21, 21, 135, 131, true)
        for (let a = 0; a < 5; a++)
          box(cx + a * 2 - 4, 145, cz, 4, 16 + random() * 12, 6, 0xff9623, 2, 0, 0, -0.32, 0, 2)
      } else if (zone === 3 && i === -6) {
        box(cx, 0.025, cz, 81, 0.05, 81, 0x112639, 6)
      } else if (zone === 4 && i % 2 === 0) {
        tower(cx, cz - 17, 64, 33, 15)
        for (let a = 0; a < 7; a++) {
          const x = X + 18 + 10 * a,
            h = random() * 5 + 3
          box(x, h / 2, cz + 20, 7, h, 21, pick([0x803836, steel, 0x236071]), 8)
          solid(x, cz + 20, 7, 21, h)
        }
        box(cx, 32, cz, 4, 64, 4, 0xc17a39)
        box(cx + 15, 63, cz, 63, 3, 3, 0xc17a39)
        box(cx + 39, 52, cz, 0.22, 22, 0.22, dark)
        solid(cx, cz, 4, 4, 64)
        solid(cx + 15, cz, 63, 3, 64.5, 61.5)
      } else {
        const dense = zone === 2 || zone === 1,
          nx = dense && random() < 0.63 ? 3 : 2,
          nz = dense && random() < 0.65 ? 3 : 2
        const dx = 80 / nx,
          dz = 80 / nz
        for (let a = 0; a < nx; a++)
          for (let b = 0; b < nz; b++) {
            const x = X + 10 + dx * (a + 0.5) + (random() - 0.5) * 3,
              z = Z + 10 + dz * (b + 0.5) + (random() - 0.5) * 3
            let h = 8 + random() ** 1.5 * [227, 118, 63, 88, 36][zone]
            if (zone === 0 && random() < 0.068) h = 300 + random() * 106
            if (i === 0 && j === -1) h = a === 0 ? (b === 0 ? 78 : 54) : b === 0 ? 228 : 124
            if (j < 0 && j >= -5 && x > -48 && x < 215) h = Math.min(137 + 19 * Math.sin(x), h)
            if (z < 0 && x > 0 && x < 390 && h > 250) h = 205
            if (i === 0 && j === -2 && a === 1 && b === 0) h = 202
            if (i === 1 && j === -3 && a === 1 && b === 1) h = 243
            if (i === -2 && j === -3 && a === 0 && b === 0) h = 318
            tower(x, z, dx - 5 - random() * 5, dz - 5 - random() * 5, Math.round(h))
          }
      }
      for (const s of [-1, 1]) {
        const z = cz + s * 25
        detail(X + 8, 4, z, 0.18, 8, 0.18, steel)
        detail(X + 7.25, 8, z, 1.7, 0.15, 0.22, steel)
        detail(X + 6.6, 7.86, z, 0.89, 0.16, 0.28, 0xffb676, 2)
        if (random() < 0.58) palm(X - 9.4, 0, z)
        if (zone === 1) {
          detail(X - 9.4, 0.51, z + 9, 1.8, 1, 4, 0x7d3851)
          for (let s of [-1, 1]) {
            detail(X - 9.4, 1.6, z + 9 + s * 1.77, 0.12, 1.33, 0.12, steel)
            detail(X - 9.4, 1.1, z + 9 + s, 1, 0.19, 0.85, gold, 2)
          }
          detail(X - 9.4, 2.2, z + 9, 2.3, 0.24, 4.4, pink, 2)
          detail(X, 9, z, 25, 0.07, 0.07, dark, 0, 0, 0, 0.065)
        }
      }
      if (i % 3 === 0) {
        sign(X + 4.4, 6.8, Z + 17, 7, 1.73, 28 + Math.floor(random() * 4))
        detail(X + 8, 3.5, Z + 17, 0.2, 7, 0.2, steel)
      }
      patrols.push(new Block(X + 8, cz, 4, 53, 0))
    }
  // Bright pushcarts, striped awnings and lanterns at the curb
  for (let x = -900; x <= 900; x += 100)
    for (let z = -700; z < 940; z += 100) {
      if (district(x, z) === 0 && z % 300 !== 0) continue
      const a = x + 9.3,
        b = z + 38,
        c = z % 200 ? gold : pink
      solid(a, b, 1.75, 4.6, 1.02)
      detail(a, 0.53, b, 1.75, 1, 4.6, 0x703239)
      detail(a, 1, b, 1.96, 0.14, 4.88, 0x865447)
      for (let j = -4; j <= 4; j++) {
        detail(a, 2.38, b + j * 0.54, 2.33, 0.21, 0.53, j % 2 ? c : 0xc2ac94, 0, 0, 0, 0.12)
        detail(a, 1.26, b + j * 0.41, 0.58, 0.31, 0.3, j % 2 ? 0xa05631 : 0x854541)
      }
      for (let s of [-1, 1]) {
        detail(a, 1.66, b + 2.18 * s, 0.082, 1.42, 0.082, steel)
        detail(a - 0.84, 1.84, b + 1.88 * s, 0.32, 0.49, 0.32, c, 2, 0, 0, 0, 0, 1)
      }
      sign(a - 1, 0.62, b, 3.4, 0.65, 2, -PI / 2)
    }
  // Elevated transit lines, service decks and connecting walkways
  for (let z of [-200, 300, -600, 700]) {
    box(0, 30, z, 2010, 2.4, 9, steel)
    solid(0, z, 2010, 9, 31.2, 28.8)
    box(0, 30.6, z, 2010, 0.25, 9.3, blue, 2)
    for (let x = -950; x < 1000; x += 50)
      if (x % 100 !== 0) {
        box(x, 14, z, 2.4, 29, 2.4, steel)
        solid(x, z, 2.4, 2.4, 29)
      }
  }
  for (let x of [-300, 400]) {
    const mid = (limit + shore) / 2,
      span = limit - shore
    box(x, 17, mid, 13, 2, span, steel)
    solid(x, mid, 13, span, 18, 16)
    box(x, 18, mid, 12.7, 0.02, span, dark, 4)
    for (let s of [-1, 1]) box(x + s * 6.4, 18.3, mid, 0.24, 0.63, span, gold, 2)
    for (let z = -650; z < 1000; z += 100) {
      box(x, 8, z, 1.6, 16, 2, steel)
      solid(x, z, 1.6, 2, 16)
    }
  }
  for (let i = -3; i <= 3; i++)
    for (let j = -5; j <= 3; j += 2) {
      let z = j * 100 + 30,
        x = i * 100,
        y = 40 + random() * 22
      if (sites.some((site) => Math.abs(x - site.x) < 65 && Math.abs(z - site.z) < 45)) continue
      box(x, y, z, 52, 2, 6, steel)
      box(x, y, z, 52, 0.24, 6.1, gold, 2)
      solid(x, z, 52, 6, y + 1, y - 1)
      if (i % 2 === 0) patrols.push(new Block(x, z, 20, 5, y + 1))
    }
  for (let i = 0; i < 3100; i++) {
    const a = random() * TAU,
      r = 1040 + random() * 1390,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r
    if (z < shore + 40 || Math.max(Math.abs(x), Math.abs(z)) < 1030) continue
    const h = 21 + random() ** 2 * 338
    box(x, h / 2, z, 24 + random() * 48, h, 25 + random() * 40, 0x1e3055, 1, i)
    if (h > 263) box(x, h, z, 11, 26, 12, steel)
  }
  // The launch deck has recessed inspection hatches and inlaid runway lights.
  for (let j = 0; j < 4; j++) {
    const z = 13 + j * 3.1
    detail(-12.15, 186.025, z, 1.08, 0.04, 2.6, dark)
    for (let n = 0; n < 11; n++) detail(-12.15, 186.059, z - 1 + n * 0.19, 0.98, 0.037, 0.063, steel)
    detail(-12.76, 186.04, z, 0.044, 0.04, 2, blue, 2)
  }
  for (let x of [-41, -29]) {
    machine(x, 186, 16)
    palm(x, 186, 22, 1.3)
  }
  machine(-16, 186, 32)
  for (let i = 0; i < 4; i++) {
    let x = -15.55 - i * 9
    box(x, 186.1, 10.35, 8.35, 0.2, 0.6, steel)
    box(x, 186.21, 10.35, 7, 0.036, 0.09, blue, 2)
    box(x + 4.4, 186.1, 10.35, 0.61, 0.24, 0.76, dark)
    for (let i = 0; i < 5; i++) detail(x + 4.19 + i * 0.1, 186.229, 10.35, 0.048, 0.03, 0.49, steel)
  }
  for (let i = 0; i < 16; i++) box(-11.36, 186.04, 11 + i * 2.15, 0.42, 0.09, 1.4, i % 2 ? gold : dark)
  for (let i = 0; i < 2; i++) box(-11.2 - i * 4, 186.025, 24, 0.04, 0.05, 21, 0x8293ab)
  for (let x of [-48, -23]) {
    box(x, 179.6, -53, 0.38, 1.2, 0.38, pink, 2)
    machine(x, 179, -48)
  }
  box(-36, 179.04, -36, 19, 0.07, 19, steel, 7)
  // Elevator landing
  const { x, y, z } = apartment
  box(x, y + 0.035, z, 3, 0.07, 3, dark)
  for (const s of [-1, 1]) {
    box(x + s * 1.45, y + 0.08, z, 0.06, 0.02, 2.95, gold, 2)
    box(x, y + 0.08, z + s * 1.45, 2.95, 0.02, 0.06, gold, 2)
  }
  buildDestinations(solid, palm)
  finish()
}
