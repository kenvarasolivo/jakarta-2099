import { interceptor } from './interceptor'
import { shore } from './geography'
import * as T from 'three'
import { canvas, scene, V, PI, forward, clamp, damp, transform, rng, clock, turn, camera } from './math'
import { Block, nearby, limit } from './world'
import { p, v, hero, view, teleport, actor, refresh, release } from './player'
import { axis, down, tap } from './input'
import { tone, impact } from './audio'
import { burst } from './fx'
const r = rng(98),
  palette = [0x336695, 0x80313a, 0x718493, 0x17213f, 0x247773, 0xa77c46]
export class Car {
  speed = 0
  wheel = 0
  drift = 0
  steer = 0
  parked = true
  constructor(
    public pos: V,
    public yaw: number,
    public type = 0,
    public color = palette[Math.floor(r() * 6)],
  ) {}
}
export const cars: Car[] = [new Car(new V(-6.3, 0, 9), 0, 2, 0x921b29)]
for (let i = -9; i <= 9; i++) {
  for (let j = 0; j < 36; j++) {
    const s = j % 2 ? 1 : -1,
      k = (j >> 1) * 110 - 961 + r() * 53
    for (const xAxis of [false, true]) {
      const road = i * 100 - s * (r() < 0.43 ? 4.65 : 2)
      const c = new Car(
        xAxis ? new V(k, 0, road) : new V(road, 0, k),
        xAxis ? (s * PI) / 2 : s < 0 ? PI : 0,
        j % 4,
      )
      c.parked = false
      c.speed = (xAxis ? 12 : 15) + r() * 3
      if (c.pos.z > shore + 10) cars.push(c)
    }
    if (j % 2 === 0 && j >= 4 && j < 20) cars.push(new Car(new V(i * 100 - 6.7, 0, j * 100 - 953), 0, j % 4))
  }
}
export let car: Car | undefined,
  available: Car | undefined,
  skid = false,
  transition = 0
let driveSpeed = 0
export const nightjar = new Car(new V(), 0, 0, 0x182338)
const model = interceptor()
model.root.visible = false
scene.add(model.root)
export function deploy() {
  if (!cars.includes(nightjar)) cars.push(nightjar)
  nightjar.pos.set(-4.65, 0, 21)
  nightjar.yaw = nightjar.drift = nightjar.steer = transition = 0
  nightjar.speed = driveSpeed = 9
  car = nightjar
  teleport(car.pos, 0, -0.22)
  view.orbit = 0
}
const door = new V()
export function doorPose() {
  if (transition <= 0) return
  const a = transition / (car ? 0.33 : 0.32)
  actor.root.position.lerp(door, a)
  actor.root.position.y -= 0.53 * (car ? 1 - a : a)
  actor.hip.rotation.x -= 0.4 * (car ? 1 - a : a)
  actor.shadow.visible = false
}
function clearAt(q: V, rad: number, blocks: Set<Block>) {
  for (const b of blocks) if (b.base < 1.83 && b.h > 0 && b.inside(q.x, q.z, rad)) return false
  return q.z > shore + 5 && Math.max(Math.abs(q.x), Math.abs(q.z)) < limit
}
export function leave(force = false) {
  if (!car) return
  const c = car,
    blocks = nearby(c.pos, 12)
  const oldHp = hero.hp,
    cool = hero.cool.slice()
  for (let j = 0; j < 14; j++) {
    const q = c.pos
      .clone()
      .addScaledVector(forward(c.yaw + ((j % 2 ? 1 : -1) * PI) / 2), 2.15 + Math.floor(j / 2) * 0.74)
    if (!force && (!clearAt(q, 0.55, blocks) || cars.some((a) => a !== c && a.pos.distanceTo(q) < 2)))
      continue
    door.copy(c.pos)
    car = undefined
    c.speed = 0
    c.steer = c.drift = 0
    skid = false
    transition = force ? 0 : 0.32
    teleport(q, view.yaw, -0.16)
    hero.hp = oldHp
    hero.cool = cool
    actor.root.visible = true
    tone(176, 63, 0.28, 0.21)
    break
  }
}
export function vehicles(dt: number, worldDt: number) {
  transition = Math.max(0, transition - dt)
  available = undefined
  let closest = 5.1
  for (const c of cars) {
    if (c === car) continue
    if (!c.parked) {
      const q = c.pos
      const angle = c.yaw
      // Traffic yields when the player occupies the lane ahead.
      if (p.y < 2 && Math.abs(q.x - p.x) < 14 && Math.abs(q.z - p.z) < 14) {
        const dx = p.x - q.x,
          dz = p.z - q.z
        const along = dx * Math.sin(angle) - dz * Math.cos(angle)
        const side = dx * Math.cos(angle) + dz * Math.sin(angle)
        if (along > 0 && along < (car ? 8 : 4.1) && Math.abs(side) < (car ? 2 : 1.55)) {
          if (!car && q.distanceTo(p) < closest) {
            available = c
            closest = q.distanceTo(p)
          }
          continue
        }
      }
      q.x += Math.sin(angle) * worldDt * c.speed
      q.z -= Math.cos(angle) * worldDt * c.speed
      if (Math.abs(q.x) > 1000) q.x = -Math.sign(q.x) * 999.9
      if (q.z < shore + 9) q.z = limit
      if (q.z > limit) q.z = shore + 9
    }
    const d = c.pos.distanceTo(p)
    if (!car && d < closest) {
      available = c
      closest = d
    }
  }
  if ((car || (available && hero.ground && p.y < 2)) && tap('KeyE')) {
    if (car) {
      leave()
      return
    }
    if (available && p.y < 2) {
      door.copy(p)
      hero.jumpHold = undefined
      car = available
      car.parked = true
      transition = 0.33
      hero.lock = false
      release()
      view.yaw = car.yaw
      view.pitch = -0.22
      view.orbit = 0
      driveSpeed = car.speed
      tone(62, 202, 0.49, 0.35)
    }
  }
  if (!car) return
  const c = car,
    gas = axis('KeyW', 'KeyS'),
    hand = down('Space'),
    steer = axis('KeyD', 'KeyA')
  const brake = gas * driveSpeed < 0
  driveSpeed += gas * dt * (brake ? 32 : c === nightjar ? 25 : 17)
  driveSpeed =
    clamp(driveSpeed, -14, c === nightjar ? 58 : 48) * Math.exp(-dt * (hand ? 1.55 : gas ? 0.08 : 0.6))
  c.steer = damp(c.steer, steer, 9, dt)
  c.yaw += c.steer * clamp(driveSpeed * 0.28, -1, 1) * dt * (hand ? 3.5 : 2.35 - 0.024 * Math.abs(driveSpeed))
  c.drift = damp(c.drift, hand ? c.steer * 0.76 : c.steer * 0.0018 * driveSpeed, hand ? 6 : 3.1, dt)
  skid = (hand || brake || Math.abs(c.drift) > 0.26) && Math.abs(driveSpeed) > 6
  const heading = forward(c.yaw),
    velocity = forward(c.yaw - c.drift).multiplyScalar(driveSpeed)
  const q = c.pos.clone().addScaledVector(velocity, dt)
  const blocks = nearby(q, 5)
  const radius = c === nightjar ? 1.44 : 1.04
  const offset = c === nightjar ? 1.42 : 1.23
  if ([0, -offset, offset].every((d) => clearAt(q.clone().addScaledVector(heading, d), radius, blocks)))
    c.pos.copy(q)
  else {
    if (Math.abs(driveSpeed) > 4) {
      impact()
      burst(q, 0xff8833)
      view.kick = 0.15
    }
    driveSpeed *= -0.23
  }
  c.speed = driveSpeed
  p.copy(c.pos)
  v.copy(velocity)
  hero.ground = true
  refresh()
  view.orbit -= dt
  if (view.orbit <= 0 && Math.abs(c.speed) > 1) {
    view.yaw = turn(view.yaw, c.yaw, 5, dt)
    view.pitch = damp(view.pitch, -0.215, 4, dt)
  }
}
function instances(count: number, geometry: T.BufferGeometry) {
  const mesh = new T.InstancedMesh(
    geometry,
    new T.MeshPhongMaterial({ specular: 0x39435c, shininess: 40, flatShading: true }),
    count,
  )
  mesh.frustumCulled = false
  scene.add(mesh)
  return mesh
}
function bodyGeometry(glass: boolean) {
  const pos: number[] = [],
    idx: number[] = []
  // Four longitudinal rings, beveled belt line, inset roof and sloped windscreen.
  const sections = glass
    ? [
        [0, 1, 0.98, 0],
        [0.07, 1, 0.97, 0],
        [0.94, 0.86, 0.61, 0.038],
        [1, 0.77, 0.57, 0.038],
      ]
    : [
        [0, 0.87, 0.94, 0],
        [0.26, 0.98, 1, 0],
        [0.81, 1, 1, 0],
        [1, 0.89, 0.954, 0.012],
      ]
  sections.forEach(([height, width, len, shift], j) => {
    const corners = [
      [-0.42, -0.5],
      [0.42, -0.5],
      [0.5, -0.436],
      [0.5, 0.436],
      [0.42, 0.5],
      [-0.42, 0.5],
      [-0.5, 0.436],
      [-0.5, -0.436],
    ]
    corners.forEach(([x, z], i) => {
      pos.push(x * width, height - 0.5, z * len + shift)
      const k = j * 8 + i,
        l = j * 8 + ((i + 1) % 8)
      if (j) idx.push(k - 8, k, l, l, l - 8, k - 8)
      if (i > 0 && i < 7 && j === 3) idx.push(24, k + 1, k)
    })
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const hull = instances(300, bodyGeometry(false)),
  glass = instances(300, bodyGeometry(true))
const lightMap = canvas(64, 64),
  fade = lightMap.createRadialGradient(32, 32, 1, 32, 32, 32)
fade.addColorStop(0, '#fffa')
fade.addColorStop(1, '#fff0')
lightMap.fillStyle = fade
lightMap.fillRect(0, 0, 64, 64)
const pools = new T.InstancedMesh(
  new T.PlaneGeometry(),
  new T.MeshBasicMaterial({
    transparent: true,
    map: new T.CanvasTexture(lightMap.canvas),
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
  3600,
)
pools.frustumCulled = false
scene.add(pools)
const shapes = instances(18000, new T.BoxGeometry()),
  wheels = instances(540, new T.CylinderGeometry(0.36, 0.36, 0.25, 12))
const color = new T.Color(),
  local = new T.Matrix4(),
  base = new T.Matrix4()
function put(m: T.InstancedMesh, matrix: T.Matrix4, c: number, brightness = 1) {
  if (m.count >= m.instanceMatrix.count) return
  m.setMatrixAt(m.count, matrix)
  m.setColorAt(m.count++, color.setHex(c).multiplyScalar(brightness))
}
function piece(x: number, y: number, z: number, w: number, h: number, d: number, c: number, bri = 1, rx = 0) {
  put(shapes, local.multiplyMatrices(base, transform(x, y, z, w, h, d, 0, 0, rx)), c, bri)
}
export function traffic(dt: number) {
  model.root.visible = false
  shapes.count = wheels.count = hull.count = glass.count = pools.count = 0
  for (const c of cars) {
    const dist = c.pos.distanceTo(camera.position)
    if (dist > 740 || (!car && dist < 2.9 && camera.position.y < 2.32 && c.pos.distanceTo(p) > 1.45)) continue
    const q = c.pos,
      h = [1.48, 1.41, 1.285, 1.73][c.type],
      len = [3.66, 4.59, 4.64, 4.8][c.type]
    c.wheel += c.speed * dt * 2.9
    base.copy(transform(q.x, q.y, q.z, 1, 1, 1, -c.yaw, c.steer * c.speed * 0.0016))
    if (c === nightjar) {
      model.root.visible = true
      model.root.position.copy(q)
      model.root.rotation.y = -c.yaw
      model.wheels.forEach((w) => {
        w.rotation.order = 'YXZ'
        w.rotation.y = w.position.z < 0 ? -0.3 * c.steer : 0
        w.rotation.x = -c.wheel * 0.66
      })
    } else if (dist < 104) {
      put(hull, local.multiplyMatrices(base, transform(0, 0.6, 0, 2, 0.67, len)), c.color, 0.68)
      put(
        glass,
        local.multiplyMatrices(base, transform(0, h * 0.5 + 0.436, 0.14, 1.83, h - 0.87, len * 0.69)),
        0x233555,
        0.62,
      )
    } else {
      piece(0, 0.607, 0, 2, 0.64, len, c.color, 0.47)
      piece(0, h * 0.5 + 0.416, 0.19, 1.76, h - 0.84, len * 0.57, 0x132339)
    }
    if (!c.parked || car === c) {
      for (const s of [-1, 1]) {
        const size = clamp(dist * 0.011, 1, 3)
        put(
          pools,
          transform(
            q.x - s * 3.1 * Math.sin(c.yaw),
            0.065,
            q.z + s * 3.1 * Math.cos(c.yaw),
            3.7 * size,
            6.1 * size,
            1,
            -c.yaw,
            0,
            -PI / 2,
          ),
          s === 1 ? 0xff1523 : 0x9fe5ff,
          s === 1 ? 0.4 : 0.51,
        )
      }
    }
    if (c === nightjar) continue
    piece(0, 0.69, -len * 0.5, 1.81, 0.155, 0.09, 0xbaf5ff, 3.8)
    piece(0, 0.64, len * 0.5, 1.93, 0.36, 0.065, 0x080f1c)
    piece(
      0,
      0.717,
      len * 0.5,
      1.78,
      0.055,
      0.095,
      0xff1420,
      c === car && (down('KeyS') || down('Space')) ? 5 : 1.55,
    )
    if (dist > 110) continue
    piece(0, h, 0.26, 1.49, 0.051, len * 0.35, c.color, 0.71)
    piece(0, 0.25, 0, 2.01, 0.14, len * 0.98, 0x101729)
    piece(0, 0.479, len * 0.5, 0.51, 0.132, 0.099, 0x7994ac)
    piece(0, 0.94, len * 0.45, 1.96, 0.053, 0.18, 0x0d1521)
    piece(0, h * 0.5 + 0.43, len * 0.315, 1.59, 0.05, h - 0.72, 0x192b45, 0.63, -0.6)
    piece(0, 0.925, len * 0.353, 1.53, 0.042, 0.28, 0x132234)
    for (let j = 0; j < 4; j++)
      piece(0, 0.975 + j * 0.077, len * 0.298 - 0.082 * j, 1.72, 0.03, 0.063, 0x0b1626)
    piece(0, 0.9, -len * 0.39, 1.8, 0.14, len * 0.19, 0x385574)
    piece(0, 0.971, -len * 0.35, 1.15, 0.016, len * 0.087, 0x112036)
    piece(0, 0.018, 0, 2.13, 0.03, len, 0x090f1a)
    for (const s of [-1, 1]) {
      piece(0.762 * s, 0.69, len * 0.5, 0.292, 0.11, 0.105, 0xff2218, 1.89)
      piece(0.722 * s, 0.31, len * 0.495, 0.32, 0.1, 0.142, 0x080910)
      piece(s * 0.917, 1.1, 0.18, 0.061, h - 0.73, 0.13, c.color)
      piece(s * 0.975, 0.66, -len / 2, 0.08, 0.23, 0.09, 0xffc937, 2)
      piece(s * 0.93, 0.974, -0.64, 0.35, 0.102, 0.136, c.color, 0.56)
      for (let z of [-1, 1]) {
        const wz = z * len * 0.316
        put(
          wheels,
          local.multiplyMatrices(
            base,
            transform(s * 0.97, 0.38, wz, 1, 1, 1, z < 0 ? -0.3 * c.steer : 0, PI / 2, c.wheel),
          ),
          0x080f1c,
        )
        piece(s * 1.1, 0.38, wz, 0.025, 0.33, 0.15, 0x657894, 1, c.wheel)
      }
    }
  }
  const t = clock.value
  for (const z of [-200, 300, -600, 700])
    for (let j = 0; j < 6; j++) {
      const x = ((t * 29 + Math.abs(z) * 4.37) % 2100) - 1050 - j * 12.3
      base.copy(transform(x, 33, z, 1, 1, 1))
      piece(0, 0, 0, 12, 3.43, 3.96, 0x6a779a)
      piece(0, 0.22, 0, 11.67, 1.32, 4, 0x173454)
      piece(0, -0.8, 0, 12, 0.23, 4.1, 0x3ceeff, 2)
      for (let k = -4; k <= 4; k += 2) piece(k, 0.31, 0, 1.74, 1.05, 4.05, 0xbce7ff, 1.45)
    }
  for (let i = 0; i < 88; i++) {
    let s = i % 2 ? 1 : -1
    base.copy(
      transform(
        (((t * 34 + i * 132.21) % 2700) - 1350) * s,
        236 + ((i * 43) % 188),
        Math.sin(i * 84) * 1060,
        1,
        1,
        1,
      ),
    )
    piece(0, 0, 0, 8, 1.3, 3, 0x172135)
    piece(-s * 4, 0, 0, 1, 0.65, 3.25, 0xff2645, 2)
    piece(s * 4, 0, 0, 1, 0.54, 3, 0x8beeff, 3)
    piece(-s * 7, 0, 0, 6, 0.12, 0.43, 0x64acfe, 1.6)
  }
  for (const m of [shapes, wheels, hull, glass, pools]) {
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
}
