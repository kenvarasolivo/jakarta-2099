import * as T from 'three'
import { PI, TAU, clamp, damp, scene } from './math'
const mats = new Map<number, T.Material>()
function paint(c: number) {
  let m = mats.get(c)
  if (!m) {
    m =
      c < 0
        ? new T.MeshBasicMaterial({ color: new T.Color(-c).multiplyScalar(2.4) })
        : new T.MeshPhongMaterial({
            color: c,
            specular: c === cloth ? 0x171628 : 0x516589,
            shininess: 24,
            flatShading: true,
          })
    mats.set(c, m)
  }
  return m
}
const cloth = 0x080c19,
  hard = 0x142137,
  edge = 0x354663,
  black = 0x030615,
  cyan = -0x20ecff,
  red = 0xb70929
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 12, 10)
export function part(root: T.Object3D, x: number, y: number, z: number) {
  const obj = new T.Group()
  obj.position.set(x, y, z)
  root.add(obj)
  return obj
}
export function mesh(
  root: T.Object3D,
  g: T.BufferGeometry,
  col: number,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  d = 1,
) {
  const obj = new T.Mesh(g, paint(col))
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  root.add(obj)
  return obj
}
export function plate(
  root: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  angle = 0,
) {
  const m = mesh(root, cube, c, x, y, z, w, h, d)
  m.rotation.z = angle
  return m
}
export function oval(
  root: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return mesh(root, ball, c, x, y, z, w, h, d)
}
// Tailored cross sections in local joint space. Forward faces -Z.
function shell(root: T.Object3D, c: number, rows: number[][], n = 10) {
  const pos: number[] = [],
    idx: number[] = []
  rows.forEach(([y, w, d, z = 0], j) => {
    for (let i = 0; i < n; i++) {
      let a = ((i + 0.5) * TAU) / n,
        k = j * n + i,
        l = j * n + ((i + 1) % n)
      pos.push(Math.cos(a) * w, y, Math.sin(a) * d + z)
      if (j) idx.push(k - n, k, l, l, l - n, k - n)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return mesh(root, g, c, 0, 0, 0)
}
export function shade() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d')!,
    g = c.createRadialGradient(32, 32, 1, 32, 32, 32)
  g.addColorStop(0, '#000e')
  g.addColorStop(1, '#0000')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ transparent: true, map: new T.CanvasTexture(canvas), depthWrite: false }),
  )
  m.rotation.x = -PI / 2
  scene.add(m)
  return m
}
const ribbonMaterial = new T.MeshPhongMaterial({
  color: 0xe3092c,
  emissive: 0x570416,
  side: T.DoubleSide,
  flatShading: true,
})
export class Actor {
  root = part(scene, 0, 0, 0)
  hip = part(this.root, 0, 0.94, 0)
  chest = part(this.hip, 0, 0.06, 0)
  head = part(this.chest, 0, 0.564, 0)
  limbs: { arm: T.Group; fore: T.Group; leg: T.Group; shin: T.Group; foot: T.Group; s: number }[] = []
  blade = part(this.chest, 0, 0.22, 0.21)
  tip = part(this.blade, 0, -1.02, 0)
  scarf: T.Mesh<T.BufferGeometry>[] = []
  shadow = shade()
  phase = 0
  run = 0
  constructor(public bot = 0) {
    const heavy = bot === 2,
      light = bot ? -0xff2736 : cyan,
      armor = heavy ? 0x91502b : bot ? 0x762d41 : hard
    shell(this.hip, cloth, [
      [-0.145, 0.13, 0.095],
      [-0.05, 0.2, 0.14],
      [0.085, 0.16, 0.12],
    ])
    shell(this.chest, cloth, [
      [-0.05, 0.158, 0.107],
      [0.135, 0.145, 0.12],
      [0.39, 0.245, 0.144],
      [0.47, 0.219, 0.12],
      [0.54, 0.085, 0.07],
    ])
    for (let j = 0; j < 3; j++)
      shell(this.chest, hard, [
        [0.036 + j * 0.068, 0.155 + j * 0.012, 0.121],
        [0.085 + j * 0.068, 0.18 + j * 0.012, 0.139],
        [0.111 + j * 0.068, 0.155, 0.124],
      ])
    shell(this.chest, armor, [
      [0.2, 0.17, 0.13],
      [0.32, 0.244, 0.176],
      [0.443, 0.268, 0.144],
      [0.505, 0.139, 0.106],
    ])
    for (let i of [-1, 1]) {
      plate(this.chest, edge, 0.118 * i, 0.35, 0.15, 0.145, 0.17, 0.04, -i * 0.35)
      plate(this.chest, light, 0.12 * i, 0.362, 0.175, 0.094, 0.014, 0.006, -i * 0.35)
      plate(this.chest, light, 0.12 * i, 0.34, -0.16, 0.114, 0.014, 0.02, i * 0.37)
    }
    plate(this.chest, black, 0, 0.3, 0.172, 0.074, 0.34, 0.047)
    for (let j = 0; j < 4; j++) plate(this.chest, light, 0, 0.42 - j * 0.046, 0.2, 0.035, 0.02, 0.012)
    shell(this.hip, black, [
      [-0.042, 0.206, 0.15],
      [0.056, 0.191, 0.15],
    ])
    for (let j = 0; j < 10; j++) {
      const a = (j * TAU) / 10
      plate(
        this.hip,
        j === 0 ? edge : hard,
        0.2 * Math.sin(a),
        0,
        0.15 * Math.cos(a),
        0.094,
        0.093,
        0.058,
      ).rotation.y = a
    }
    shell(
      this.head,
      black,
      [
        [-0.054, 0.061, 0.084, -0.02],
        [0.025, 0.117, 0.139, -0.016],
        [0.16, 0.137, 0.134],
        [0.226, 0.099, 0.108],
        [0.249, 0.01, 0.01],
      ],
      14,
    )
    shell(
      this.head,
      armor,
      [
        [0.074, 0.136, 0.143, 0.025],
        [0.17, 0.146, 0.15, 0.01],
        [0.222, 0.117, 0.128, 0.018],
        [0.259, 0.065, 0.09, 0.019],
        [0.268, 0, 0, 0.013],
      ],
      14,
    )
    for (let s of [-1, 1]) {
      plate(this.head, light, s * 0.056, 0.071, -0.145, 0.114, 0.023, 0.021, s * 0.12).rotation.y = -s * 0.32
      plate(this.head, edge, s * 0.124, 0.077, 0.032, 0.036, 0.128, 0.093, -s * 0.13)
      plate(this.head, light, s * 0.144, 0.075, 0.025, 0.009, 0.023, 0.07)
      plate(this.head, light, s * 0.057, 0.127, 0.148, 0.085, 0.014, 0.014, -s * 0.18).rotation.y = s * 0.44
    }
    if (!bot) {
      for (let j = 0; j < 3; j++)
        oval(this.chest, red, 0, 0.5 + j * 0.034, 0.02, 0.176 - j * 0.012, 0.08, 0.173).rotation.z =
          0.15 - j * 0.14
      for (let j = 0; j < 2; j++) {
        const g = new T.BufferGeometry(),
          idx: number[] = []
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(25 * 6), 3))
        for (let i = 0; i < 48; i += 2) idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
        g.setIndex(idx)
        const f = new T.Mesh(g, ribbonMaterial)
        f.frustumCulled = false
        this.chest.add(f)
        this.scarf.push(f)
      }
      plate(this.blade, black, 0, -0.325, 0, 0.079, 1.43, 0.064)
      plate(this.blade, edge, 0, -0.32, 0.036, 0.051, 1.4, 0.02)
      plate(this.blade, cyan, -0.034, -0.347, 0.044, 0.014, 1.36, 0.018)
      plate(this.blade, cyan, 0.039, -0.37, 0.044, 0.004, 1.29, 0.018)
      plate(this.blade, hard, 0, 0.385, 0, 0.25, 0.041, 0.105)
      plate(this.blade, cyan, 0, 0.404, 0, 0.186, 0.012, 0.09)
      for (let j = 0; j < 12; j++)
        plate(this.blade, j === 11 ? cyan : j % 2 ? edge : black, 0, 0.426 + j * 0.029, 0, 0.054, 0.03, 0.058)
    } else this.root.scale.setScalar(heavy ? 1.32 : 1.04)
    for (let s of [-1, 1]) {
      const arm = part(this.chest, s * 0.26, 0.405, 0),
        fore = part(arm, 0, -0.295, 0),
        leg = part(this.hip, s * 0.114, -0.065, 0),
        shin = part(leg, 0, -0.423, 0),
        foot = part(shin, 0, -0.375, 0)
      this.limbs.push({ arm, fore, leg, shin, foot, s })
      shell(arm, cloth, [
        [-0.334, 0.062, 0.066],
        [-0.115, 0.088, 0.091],
        [0, 0.095, 0.086],
        [0.055, 0.046, 0.048],
      ])
      shell(arm, armor, [
        [-0.094, 0.113, 0.124],
        [0.006, 0.12, 0.128],
        [0.087, 0.077, 0.091],
        [0.095, 0.015, 0.014],
      ]).rotation.z = s * 0.28
      plate(arm, light, s * 0.114, -0.045, 0, 0.014, 0.027, 0.134, s * 0.24)
      oval(fore, black, 0, 0, 0, 0.068, 0.074, 0.076)
      shell(fore, armor, [
        [-0.284, 0.06, 0.052],
        [-0.227, 0.079, 0.077],
        [-0.087, 0.092, 0.1],
        [-0.034, 0.077, 0.077],
      ])
      plate(fore, light, s * 0.084, -0.145, 0.029, 0.012, 0.157, 0.021, -s * 0.05)
      oval(fore, black, 0, -0.322, -0.019, 0.063, 0.099, 0.075)
      shell(leg, cloth, [
        [-0.443, 0.077, 0.075],
        [-0.33, 0.102, 0.105],
        [-0.126, 0.123, 0.119],
        [0, 0.093, 0.093],
      ])
      plate(leg, armor, 0.087 * s, -0.202, 0, 0.076, 0.183, 0.16, s * 0.094)
      for (const j of [0.12, 0.284])
        shell(leg, black, [
          [-j - 0.039, 0.124, 0.12],
          [-j, 0.125, 0.12],
        ])
      oval(shin, black, 0, 0, 0, 0.089, 0.092, 0.082)
      oval(shin, armor, 0, 0, -0.066, 0.084, 0.093, 0.058)
      shell(shin, hard, [
        [-0.378, 0.067, 0.068],
        [-0.29, 0.073, 0.08],
        [-0.149, 0.096, 0.112, 0.02],
        [-0.056, 0.085, 0.082],
      ])
      plate(shin, light, s * 0.046, -0.175, 0.107, 0.015, 0.113, 0.016)
      shell(foot, black, [
        [-0.076, 0.086, 0.158, -0.054],
        [-0.016, 0.091, 0.156, -0.051],
        [0.063, 0.068, 0.091],
      ])
      plate(foot, edge, 0, -0.066, -0.05, 0.145, 0.032, 0.27)
      plate(foot, light, 0, -0.039, 0.092, 0.096, 0.017, 0.013)
      if (heavy) {
        arm.scale.set(1.47, 1.04, 1.47)
        this.chest.scale.x = 1.2
      }
    }
  }
  pose(dt: number, t: number, speed: number, air = 0, mode = '', attack = 0, land = 0, hit = 0, combo = 0) {
    this.run = damp(this.run, clamp(speed / 6, 0, 1), 14, dt)
    this.phase += dt * (5 + Math.min(11, speed * 0.87))
    const run = this.run,
      sin = Math.sin,
      walk = sin(this.phase) * run,
      climb = mode === 'climb',
      swing = mode === 'swing',
      pull = mode === 'pull',
      slide = mode === 'slide',
      roll = mode === 'roll'
    const dive = mode === 'dive' || air < -35,
      fall = air < -2
    this.hip.position.y =
      0.94 + 0.014 * sin(t * 2.7) + 0.035 * Math.abs(walk) - 0.32 * land - (slide || roll ? 0.39 : 0)
    this.hip.rotation.x = roll
      ? -TAU * (1 - land)
      : dive
        ? -1.24
        : swing
          ? 0.49
          : pull
            ? -0.65
            : slide
              ? 0.42
              : -run * 0.19 + 0.23 * hit
    this.hip.rotation.z = mode === 'wall' ? 0.43 : 0.055 * walk
    const swingDir = combo % 2 ? -1 : 1,
      slash = sin(attack * PI)
    this.chest.rotation.y = -0.15 * walk + (attack ? (attack - 0.5) * 3.9 * swingDir : 0)
    this.chest.rotation.x = -0.24 * land - 0.23 * slash
    this.head.rotation.x = -this.hip.rotation.x * 0.53
    this.head.rotation.y = sin(t * 1.3) * 0.17
    for (const { arm, fore, leg, shin, foot, s } of this.limbs) {
      const a = walk * s
      leg.rotation.x = climb
        ? 0.78 + 0.54 * a
        : slide
          ? s * 0.72 + 0.84
          : air
            ? s === 1
              ? 0.92
              : -0.31
            : 0.16 * run + 0.71 * a + 0.84 * land
      leg.rotation.z = s * (0.11 + 0.14 * (1 - run) + 0.14 * land) * 0.64
      shin.rotation.x = climb
        ? -0.9 - 0.46 * a
        : slide
          ? -0.46
          : air
            ? -0.56 + s * 0.22
            : -0.13 - 0.76 * Math.max(0, -a) - 1.12 * land
      foot.rotation.x = -(shin.rotation.x + leg.rotation.x) * 0.6
      arm.rotation.x = climb
        ? 2 + 0.86 * a
        : mode === 'guard'
          ? 1.42
          : mode === 'wind'
            ? 2.29
            : attack && s === 1
              ? 1.55 + (0.57 - attack) * 1.59
              : s === -1 && (pull || swing)
                ? swing
                  ? 2.74
                  : 1.82
                : dive
                  ? -0.98
                  : -0.69 * a - 0.22
      arm.rotation.z = s * (0.17 + (fall && !dive && !swing ? 0.97 : 0) + 0.07 * run + 0.41 * slash)
      fore.rotation.x = climb ? 0.63 : mode === 'guard' ? 1.77 : attack ? 0.35 : 0.4 + run * 0.68
    }
    if (!this.bot) {
      if (attack || mode === 'guard') {
        if (this.blade.parent !== this.limbs[1].fore) this.limbs[1].fore.add(this.blade)
        this.blade.position.set(0, -0.35, -0.52)
        this.blade.rotation.set(PI / 2, 0, 0)
      } else {
        if (this.blade.parent !== this.chest) this.chest.add(this.blade)
        this.blade.position.set(0, 0.205, 0.226)
        this.blade.rotation.set(0, 0, -0.75)
      }
      for (let j = 0; j < 2; j++) {
        const g = this.scarf[j].geometry,
          attr = g.getAttribute('position')
        for (let i = 0; i <= 24; i++) {
          let u = i / 24,
            f = t * 4.8 - u * 8 + j * 0.9,
            w = (0.084 - 0.031 * u) * (1 - 0.28 * j)
          let x = -u * (1.17 - 0.38 * j) * (1 - run * 0.76),
            y =
              0.54 + u * (0.075 - j * 0.18) + (0.17 * sin(f) + 0.15 * sin(t * 2 - u * 3)) * u - 0.18 * u * u,
            z = 0.153 + u * (0.54 + run * 0.76 + 0.15 * sin(f))
          attr.setXYZ(i * 2, x, y + w, z)
          attr.setXYZ(i * 2 + 1, x - 0.06 * u, y - w, z + 0.067 * sin(f))
        }
        attr.needsUpdate = true
        g.computeVertexNormals()
      }
    }
  }
}
