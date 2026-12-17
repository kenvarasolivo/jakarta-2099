import { makeCape } from './cape'
import * as T from 'three'
import { PI, TAU, clamp, damp, mix, scene } from './math'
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
  rows.forEach(([y, w, d, z = 0, x = 0], j) => {
    for (let i = 0; i < n; i++) {
      let a = ((i + 0.5) * TAU) / n,
        k = j * n + i,
        l = j * n + ((i + 1) % n)
      pos.push(Math.cos(a) * w + x, y, Math.sin(a) * d + z)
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
function boyHead(head: T.Group, skin: number) {
  const hair = 0x090810
  shell(
    head,
    skin,
    [
      [-0.046, 0.023, 0.045, -0.061],
      [-0.017, 0.084, 0.111, -0.023],
      [0.058, 0.13, 0.139, -0.008],
      [0.157, 0.137, 0.143],
      [0.23, 0.109, 0.113],
      [0.258, 0, 0],
    ],
    16,
  )
  twoBlockHair(head)
  for (const s of [-1, 1]) {
    oval(head, skin, s * 0.128, 0.057, 0, 0.023, 0.039, 0.024)
    const eye = part(head, s * 0.055, 0.076, -0.135)
    eye.rotation.y = -s * 0.39
    oval(eye, 0xffedde, 0, 0, 0, 0.031, 0.012, 0.007)
    oval(eye, 0x23151b, 0, 0, -0.006, 0.012, 0.014, 0.005)
    oval(eye, 0xffffff, 0.004, 0.005, -0.011, 0.003, 0.003, 0.002)
    plate(eye, hair, 0, 0.01, -0.006, 0.062, 0.005, 0.004, s * 0.09)
    plate(eye, hair, 0, 0.036, 0, 0.063, 0.009, 0.01, s * 0.12)
    plate(head, 0x9c5452, s * 0.014, 0.006, -0.138, 0.03, 0.005, 0.006, s * 0.17)
  }
  oval(head, 0xf3c3a9, 0, 0.046, -0.143, 0.013, 0.022, 0.011)
}

// The clipped layer hugs the temples and tapers down behind the ears.
function twoBlockHair(head: T.Group) {
  const crop = 0x211e26,
    blackHair = 0x0b0a11
  shell(
    head,
    crop,
    [
      [0.016, 0.078, 0.044, 0.076],
      [0.048, 0.115, 0.069, 0.066],
      [0.095, 0.138, 0.115, 0.026],
      [0.154, 0.14, 0.135, 0.014],
      [0.206, 0.127, 0.134, 0.006],
    ],
    20,
  )
  for (const s of [-1, 1]) {
    shell(head, crop, [
      [0.061, 0.003, 0.006, -0.035, s * 0.128],
      [0.099, 0.012, 0.032, -0.028, s * 0.125],
      [0.131, 0.018, 0.06, -0.018, s * 0.123],
      [0.166, 0.017, 0.075, -0.015, s * 0.122],
    ])
  }
  // Leave a distinct ledge above the short sides and nape.
  shell(
    head,
    blackHair,
    [
      [0.109, 0.124, 0.08, 0.061],
      [0.128, 0.153, 0.123, 0.036],
      [0.167, 0.163, 0.151, 0.013],
      [0.217, 0.155, 0.161, 0.004],
      [0.268, 0.123, 0.135, 0.004],
      [0.293, 0.071, 0.093, 0.003],
      [0.302, 0, 0],
    ],
    24,
  )

  // Each lock curves away from the part, then turns back towards the brow.
  const split = -0.016
  for (const s of [-1, 1]) {
    const width = 0.14 - s * split
    for (let i = 0; i < 4; i++) {
      const t = i / 3
      const x = (u: number) => split + s * width * u
      const z = -0.169 + 0.083 * t * t
      const tip = [0.119, 0.106, 0.116, 0.09][i] + s * 0.005
      shell(head, i % 2 ? 0x101018 : blackHair, [
        [tip, 0, 0, z + 0.012, x(0.15 + 0.75 * t)],
        [tip + 0.024, 0.014, 0.014, z - 0.002, x(0.26 + 0.7 * t)],
        [0.17, 0.032, 0.026, z, x(0.33 + 0.6 * t)],
        [0.218, 0.043, 0.036, z + 0.008, x(0.19 + 0.66 * t)],
        [0.265, 0.043, 0.043, z + 0.044, x(0.11 + 0.56 * t)],
        [0.294, 0.031, 0.032, z + 0.083, x(0.23 + 0.25 * t)],
        [0.307, 0, 0, z + 0.119, x(0.27)],
      ])
    }
  }
}

const weaver = { name: 'Ember Weaver', colors: [0x16122e, 0xd32b22, 0xff9434, -0xffaa32, 0x341640] }
const casual = { name: 'Off Duty', colors: [0x182f58, 0x101014, 0xfff1d8, -0x263e6b, 0x14223c] }
export const outfits = [
  { name: 'Midnight', colors: [cloth, hard, edge, cyan, red] },
  { name: 'Solar Guard', colors: [0x441825, 0xbe3819, 0xffac41, -0xffbc39, 0x23182e] },
  { name: 'Ghost Orchid', colors: [0x393859, 0xdbe5ff, 0x9062bb, -0xff57ce, 0x832cd4] },
  { name: 'Jade Runner', colors: [0x062b30, 0x127b6a, 0x54d490, -0x96ff48, 0xffb124] },
  weaver,
  casual,
]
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
  cape?: ReturnType<typeof makeCape>
  private armored = true
  private armorPieces: T.Mesh[] = []
  private suit: { piece: T.Mesh; slot: number }[] = []
  private extras: T.Group[][] = outfits.map(() => [])
  wear(index: number) {
    const outfit = outfits[index]
    const { colors } = outfit
    this.armored = outfit !== casual && outfit !== weaver
    for (const piece of this.armorPieces) piece.visible = this.armored
    for (const { piece, slot } of this.suit) piece.material = paint(colors[slot])
    this.extras.forEach((groups, i) => groups.forEach((g) => (g.visible = i === index)))
    for (const strip of this.scarf) {
      const m = strip.material as T.MeshPhongMaterial
      m.color.set(index ? colors[4] : 0xe3092c)
      m.emissive.copy(m.color).multiplyScalar(0.13)
    }
  }
  constructor(public bot = 0) {
    if (!bot) {
      this.cape = makeCape()
      this.hip.add(this.cape)
    }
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
        const f = new T.Mesh(g, ribbonMaterial.clone())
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
    if (!bot) {
      const base = outfits[0].colors.map(paint)
      this.root.traverse((piece) => {
        if (piece instanceof T.Mesh) {
          const slot = base.indexOf(piece.material)
          if (slot >= 0) this.suit.push({ piece, slot })
        }
      })
      // Keep the animated joints, swapping only their clothing and body meshes.
      const joints = [this.hip, this.chest, this.head]
      for (const { arm, fore, leg, shin, foot } of this.limbs) joints.push(arm, fore, leg, shin, foot)
      for (const joint of joints)
        for (const child of joint.children)
          if (child instanceof T.Mesh && child !== this.cape) this.armorPieces.push(child)
      for (const outfit of [weaver, casual]) {
        const groups = this.extras[outfits.indexOf(outfit)]
        const layer = (joint: T.Group) => {
          const group = part(joint, 0, 0, 0)
          groups.push(group)
          return group
        }
        const street = outfit === casual
        const [pants, top, trim, glow] = outfit.colors
        const skin = 0xffdcc6
        const chest = layer(this.chest),
          head = layer(this.head)
        oval(layer(this.hip), pants, 0, -0.035, 0, 0.202, 0.134, 0.139)
        oval(chest, street ? skin : pants, 0, 0.53, 0, 0.078, 0.112, 0.078)
        shell(chest, top, [
          [street ? -0.09 : 0, street ? 0.225 : 0.18, 0.15],
          [0.14, street ? 0.206 : 0.157, 0.137],
          [0.37, 0.244, 0.157],
          [0.46, 0.24, 0.125],
          [0.515, 0.075, 0.074],
        ])
        if (street) {
          boyHead(head, skin)
          oval(chest, top, 0, 0.5, 0, 0.113, 0.025, 0.102)
          plate(chest, top, -0.118, 0.36, -0.136, 0.074, 0.016, 0.014)
          plate(chest, 0x19191e, -0.118, 0.319, -0.137, 0.074, 0.066, 0.013)
        } else {
          oval(head, pants, 0, 0.105, 0, 0.142, 0.17, 0.152)
          // Amber wraparound visor with four small sensor lenses.
          oval(head, top, 0, 0.113, -0.015, 0.149, 0.069, 0.152)
          oval(head, glow, 0, 0.11, -0.025, 0.15, 0.021, 0.15)
          for (const side of [-1, 1]) {
            for (const j of [1, 2])
              oval(head, glow, side * j * 0.037, 0.16, -0.151 + j * 0.009, 0.011, 0.011, 0.011)
            // Faceted abdomen and eight articulated legs on both sides.
            mesh(chest, new T.OctahedronGeometry(), pants, 0, 0.303, side * 0.157, 0.061, 0.139, 0.04)
            plate(chest, glow, 0, 0.32, side * 0.194, 0.031, 0.031, 0.008, PI / 4)
            for (const sign of [-1, 1])
              for (const row of [-2, -1, 1, 2]) {
                const y = 0.31 + row * 0.03
                const dir = Math.sign(row)
                plate(chest, pants, sign * 0.079, y, side * 0.155, 0.118, 0.016, 0.017, sign * row * 0.22)
                plate(
                  chest,
                  pants,
                  sign * 0.147,
                  y + dir * 0.05,
                  side * 0.13,
                  0.019,
                  0.091,
                  0.023,
                  -sign * dir * 0.46,
                ).rotation.x = -side * dir * 0.5
              }
          }
        }
        for (const limb of this.limbs) {
          const arm = layer(limb.arm),
            fore = layer(limb.fore),
            leg = layer(limb.leg),
            shin = layer(limb.shin),
            foot = layer(limb.foot)
          const bare = street ? skin : pants
          oval(arm, bare, 0, -0.206, 0, 0.067, 0.162, 0.069)
          oval(arm, top, 0, -0.016, 0, 0.096, 0.107, 0.104)
          shell(arm, top, [
            [-0.18, 0.091, 0.097],
            [0, 0.096, 0.103],
          ])
          shell(arm, street ? top : pants, [
            [-0.18, 0.093, 0.1],
            [-0.158, 0.094, 0.101],
          ])
          oval(fore, bare, 0, -0.119, 0, 0.066, 0.186, 0.067)
          oval(fore, street ? skin : top, 0, -0.312, -0.012, 0.052, 0.092, 0.063)
          if (!street)
            for (const y of [-0.24, -0.2, -0.16])
              shell(fore, glow, [
                [y, 0.071, 0.071],
                [y + 0.013, 0.071, 0.071],
              ])
          shell(leg, pants, [
            [-0.45, 0.092, 0.094],
            [-0.12, 0.119, 0.122],
            [0, 0.104, 0.111],
          ])
          oval(shin, pants, 0, 0, 0, 0.095, 0.105, 0.099)
          shell(shin, pants, [
            [-0.36, 0.077, 0.081],
            [-0.14, 0.097, 0.099],
            [0, 0.092, 0.094],
          ])
          const shoe = street ? trim : top
          oval(foot, shoe, 0, 0, -0.046, 0.09, 0.08, 0.163)
          shell(foot, shoe, [
            [-0.068, 0.092, 0.166, -0.046],
            [0, 0.089, 0.16, -0.046],
            [street ? 0.065 : 0.18, 0.088, 0.096],
          ])
          plate(foot, street ? top : glow, 0, -0.046, -0.05, 0.165, 0.026, 0.297)
        }
      }
      const ears = part(this.head, 0, 0, 0),
        fins = part(this.head, 0, 0, 0)
      this.extras[2].push(ears)
      this.extras[3].push(fins)
      for (const s of [-1, 1]) {
        const guard = part(this.limbs[s === 1 ? 1 : 0].arm, 0, 0, 0)
        plate(guard, 0xbe3819, s * 0.045, 0.04, 0, 0.255, 0.103, 0.293, s * 0.25)
        plate(guard, 0xffac41, s * 0.045, 0.09, 0, 0.26, 0.026, 0.29, s * 0.25)
        this.extras[1].push(guard)
        plate(ears, 0xdbe5ff, s * 0.145, 0.206, 0.04, 0.045, 0.244, 0.09, -s * 0.44)
        plate(fins, 0x127b6a, s * 0.14, 0.12, 0.105, 0.055, 0.094, 0.28).rotation.x = -0.44
      }
      this.wear(0)
    }
  }
  pose(
    dt: number,
    t: number,
    speed: number,
    air = 0,
    mode = '',
    attack = 0,
    land = 0,
    hit = 0,
    combo = 0,
    bank = 0,
    spread = 0,
  ) {
    this.run = damp(this.run, clamp(speed / 6, 0, 1), 14, dt)
    this.phase += dt * (5 + Math.min(11, speed * 0.87))
    const run = this.run,
      sin = Math.sin,
      hooked = mode === 'swing' || mode === 'pull',
      walk = hooked ? 0 : sin(this.phase) * run,
      climb = mode === 'climb',
      swing = mode === 'swing',
      pull = mode === 'pull',
      slide = mode === 'slide',
      roll = mode === 'roll'
    const dive = mode === 'dive' || (!hooked && air < -35),
      fall = air < -2
    this.hip.position.y =
      0.94 + 0.014 * sin(t * 2.7) + 0.035 * Math.abs(walk) - 0.32 * land - (slide || roll ? 0.39 : 0)
    this.hip.rotation.x = roll
      ? -TAU * (1 - land)
      : dive
        ? -1.24
        : swing
          ? 0.49 + 0.22 * Math.tanh(air / 24)
          : pull
            ? -0.65 + 0.52 * Math.tanh(air / 32)
            : slide
              ? 0.42
              : -run * 0.19 + 0.23 * hit
    this.hip.rotation.z = mode === 'wall' ? 0.43 : 0.055 * walk
    // Reach full extension at contact, then carry the blade through before unwinding.
    const cut = this.bot ? 0 : attack
    const weight = T.MathUtils.smoothstep(cut, 0, 0.24) * (1 - T.MathUtils.smoothstep(cut, 0.63, 1))
    const sweep = 2 * T.MathUtils.smoothstep(cut, 0.24, 0.62) - 1
    const overhead = combo === 3
    const yaw = overhead ? sweep * 0.94 - 0.16 : sweep * (combo === 1 ? -1.54 : combo === 2 ? 1.94 : 1.54)
    const pitch = overhead ? -sweep * 0.82 : combo === 2 ? sweep * 0.12 : -sweep * 0.43
    const drive = weight * (1 - sweep * sweep)
    this.hip.position.y -= weight * (overhead ? 0.14 : 0.065)
    this.hip.rotation.x = mix(this.hip.rotation.x, -0.12 * drive, weight)
    this.chest.rotation.y = mix(-0.15 * walk, yaw * 0.54 + 0.12, weight)
    this.chest.rotation.x = -0.24 * land - 0.11 * drive
    if (this.bot && attack) {
      this.chest.rotation.y += (attack - 0.5) * 3.9
      this.chest.rotation.x -= 0.23 * sin(attack * PI)
    }
    this.head.rotation.x = -this.hip.rotation.x * 0.53
    this.head.rotation.y = mix(sin(t * 1.3) * 0.17, -this.chest.rotation.y * 0.75, weight)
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
            : this.bot && attack && s === 1
              ? 1.55 + (0.57 - attack) * 1.59
              : dive
                ? -0.98
                : -0.69 * a - 0.22
      arm.rotation.z =
        s *
        (0.17 + (fall && !dive && !hooked ? 0.97 : 0) + 0.07 * run + 0.41 * (this.bot ? sin(attack * PI) : 0))
      fore.rotation.x = climb ? 0.63 : mode === 'guard' ? 1.77 : this.bot && attack ? 0.35 : 0.4 + run * 0.68
      if (!this.bot) {
        if (hooked) {
          // Extend the cable arm and let the legs trail through the arc.
          if (s === -1) {
            arm.rotation.x = swing ? 2.45 : 2.1
            fore.rotation.x = 0.22
          }
          leg.rotation.x = (swing ? 0.32 : -0.26) + s * 0.37 - 0.25 * Math.tanh(air / 24)
          foot.rotation.x = -(shin.rotation.x + leg.rotation.x) * 0.6
        }
        const sword = s === 1
        arm.rotation.set(
          mix(arm.rotation.x, sword ? PI / 2 + pitch - 0.22 : -0.72 - 0.42 * sweep, weight),
          sword ? weight * yaw * 0.46 : 0,
          mix(arm.rotation.z, sword ? 0 : -0.78, weight),
          'YXZ',
        )
        fore.rotation.x = mix(fore.rotation.x, sword ? 0.25 : 1.08, weight)
        if (!air) leg.rotation.x -= s * weight * (1 - run) * 0.26
        leg.rotation.z += s * weight * 0.12
      }
    }
    if (this.cape) {
      const glide = mode === 'glide'
      const open = T.MathUtils.smoothstep(spread, 0, 1)
      this.cape.visible = open > 0
      this.cape.scale.set(open * (1 + 0.014 * sin(t * 6)), open, open)
      this.cape.position.y = 0.46 * (1 - open)
      this.cape.rotation.x = 0.024 * sin(t * 7)
      this.blade.visible = open < 1 && (this.armored || !!attack || mode === 'guard')
      this.blade.scale.setScalar(1 - open)
      for (const strip of this.scarf) {
        strip.visible = this.armored && open < 1
        strip.scale.setScalar(1 - open)
      }
      this.hip.rotation.order = glide ? 'ZXY' : 'XYZ'
      if (glide) {
        this.hip.rotation.set(-1.39 + clamp(air / 60, -0.42, 0.18), 0, bank)
        this.hip.position.y = 1 + sin(t * 4) * 0.025
        this.chest.rotation.set(0, 0, 0)
        this.head.rotation.x = 0.94
        for (const { arm, fore, leg, shin, foot, s } of this.limbs) {
          arm.rotation.set(0, 0, s * 1.41)
          fore.rotation.x = 0.12
          leg.rotation.set(0, 0, s * 0.16)
          shin.rotation.x = -0.18
          foot.rotation.x = -0.65
        }
        return
      }
      if (attack || mode === 'guard') {
        if (this.blade.parent !== this.limbs[1].fore) this.limbs[1].fore.add(this.blade)
        // The grip is at +0.57 on the blade's local Y axis.
        this.blade.rotation.set(attack ? -1.32 * (1 - weight) : -PI / 2, 0, 0)
        this.blade.position.set(0, -0.57, 0).applyEuler(this.blade.rotation)
        this.blade.position.y -= 0.322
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
