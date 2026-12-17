import * as T from 'three'
import { scene, V, PI, camera, rng, clock, transform } from './math'
import { vents } from './world'
import { settings } from './render'
const particles = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 480)
particles.frustumCulled = false
scene.add(particles)
particles.count = 0
type Spark = { p: V; v: V; c: T.Color; life: number; size: number; streak?: number }
const sparks: Spark[] = []
export function burst(p: V, col = 0x40faff, count = 18, force = 6) {
  for (let i = 0; i < count && sparks.length < 480; i++) {
    const v = new V(Math.random() - 0.5, Math.random() * 0.83, Math.random() - 0.5).multiplyScalar(force * 2)
    sparks.push({
      p: p.clone(),
      v,
      c: new T.Color(col).multiplyScalar(2.4),
      life: 0.18 + Math.random() * 0.35,
      size: 0.022 + Math.random() * 0.032,
    })
  }
}
export function clash(p: V, face: number, color: number, big: boolean) {
  pulse(p, big ? 2 : 1.24, color, face)
  const count = big ? 20 : 13
  for (let i = 0; i < count && sparks.length < 480; i++) {
    const angle = ((i + Math.random() * 0.6) * 2 * PI) / count
    const v = new V(Math.cos(angle), Math.sin(angle), Math.random() * 0.6)
      .applyAxisAngle(up, -face)
      .multiplyScalar((big ? 17 : 12) * (0.65 + Math.random() * 0.55))
    sparks.push({
      p: p.clone().addScaledVector(v, 0.026),
      v,
      c: new T.Color(i % 3 ? color : 0xffde93).multiplyScalar(4),
      life: 0.09 + Math.random() * 0.09,
      size: big ? 0.044 : 0.033,
      streak: big ? 6 : 4,
    })
  }
}
const rings = Array.from({ length: 15 }, () => {
  const mesh = new T.Mesh(
    new T.RingGeometry(0.957, 1, 80),
    new T.MeshBasicMaterial({
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  scene.add(mesh)
  mesh.visible = false
  return { mesh, age: 1, radius: 1, duration: 0.46 }
})
let id = 0
export function pulse(p: V, radius: number, col = 0x37edff, face?: number) {
  const r = rings[id++ % rings.length]
  r.age = 0
  r.radius = radius
  r.duration = face !== undefined ? 0.17 : 0.51
  r.mesh.position.copy(p)
  if (face === undefined) r.mesh.position.y += 0.21
  r.mesh.visible = true
  r.mesh.rotation.set(face === undefined ? PI / 2 : 0.19, -(face ?? 0), 0, 'YXZ')
  r.mesh.material.color.setHex(col).multiplyScalar(2)
}
const cable = new T.Mesh(
  new T.CylinderGeometry(0.021, 0.021, 1, 6),
  new T.MeshBasicMaterial({ color: new T.Color(0.12, 2.3, 3) }),
)
const bolt = new T.Mesh(new T.SphereGeometry(0.138), cable.material)
scene.add(cable, bolt)
const up = new V(0, 1, 0)
export function line(from: V, to?: V, age = 0) {
  bolt.visible = cable.visible = !!to
  if (!to) return
  let v = to
    .clone()
    .sub(from)
    .multiplyScalar(Math.min(age * 18, 1))
  cable.position.copy(from).addScaledVector(v, 0.5)
  bolt.position.copy(from).add(v)
  cable.scale.set(1, v.length(), 1)
  cable.quaternion.setFromUnitVectors(up, v.normalize())
}
const rand = rng(650)
const rain = new T.BufferGeometry(),
  a = []
for (let i = 0; i < 790; i++) {
  const x = rand() * 40 - 20,
    y = rand() * 31 - 15,
    z = rand() * 40 - 20
  a.push(x, y, z, x + 0.018, y + 0.14, z)
}
rain.setAttribute('position', new T.Float32BufferAttribute(a, 3))
const drops = new T.LineSegments(
  rain,
  new T.LineBasicMaterial({ transparent: true, color: 0xbadfff, opacity: 0.135, depthWrite: false }),
)
scene.add(drops)
const steam = new T.InstancedMesh(
  new T.IcosahedronGeometry(1, 0),
  new T.MeshBasicMaterial({ color: 0xb3d8ff, transparent: true, opacity: 0.057, depthWrite: false }),
  140,
)
scene.add(steam)
steam.frustumCulled = false
export function effects(dt: number) {
  drawLightning(dt)
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]
    s.life -= dt
    if (s.life <= 0) {
      sparks.splice(i, 1)
      continue
    }
    s.p.addScaledVector(s.v, dt)
    s.v.y -= 12 * dt
  }
  particles.count = sparks.length
  sparks.forEach(({ p, c, v, size, life, streak }, i) => {
    if (streak) {
      const width = size * Math.min(1, life * 10)
      particles.setMatrixAt(
        i,
        transform(
          p.x,
          p.y,
          p.z,
          width,
          width,
          streak * life,
          Math.atan2(v.x, v.z),
          0,
          -Math.atan2(v.y, Math.hypot(v.x, v.z)),
        ),
      )
    } else particles.setMatrixAt(i, transform(p.x, p.y, p.z, size, size * (1 + life * 6), size, 0, v.x, v.z))
    particles.setColorAt(i, c)
  })
  particles.instanceMatrix.needsUpdate = true
  if (particles.instanceColor) particles.instanceColor.needsUpdate = true
  for (const r of rings)
    if (r.mesh.visible) {
      r.age += dt / r.duration
      r.mesh.visible = r.age < 1
      r.mesh.scale.setScalar((1 - (1 - r.age) ** 2) * r.radius)
      r.mesh.material.opacity = 0.85 * (1 - r.age)
    }
  const t = clock.value
  drops.visible = settings.quality > 0
  drops.position.copy(camera.position)
  drops.position.y += 3 - ((t * 9) % 6)
  let n = 0
  for (const p of vents)
    if (p.distanceToSquared(camera.position) < 7500 && n < 135)
      for (let j = 0; j < 5; j++) {
        const u = (t * 0.43 + j / 5) % 1,
          s = 0.2 + 0.6 * Math.sin(u * PI)
        steam.setMatrixAt(n++, transform(p.x + u * u * 1.67, p.y + u * 3, p.z, s, s, s, u * 4))
      }
  steam.count = n
  steam.instanceMatrix.needsUpdate = true
}

const arcs: { from: V; to: V; life: number }[] = []
const discharge = new T.InstancedMesh(
  new T.CylinderGeometry(1, 1, 1, 5),
  new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
  256,
)
discharge.count = 0
discharge.frustumCulled = false
scene.add(discharge)
export function lightning(from: V, to: V) {
  arcs.push({ from, to, life: 0.31 })
  burst(to, 0x998aff, 26, 6)
}
const segment = new T.Object3D()
function drawLightning(dt: number) {
  discharge.count = 0
  if (!arcs.length) return
  const jitter = () => Math.random() - 0.5
  const core = new T.Color(1.7, 2.1, 3),
    glow = new T.Color(0.25, 0.07, 0.96)
  function beam(a: V, b: V, width: number) {
    const delta = b.clone().sub(a)
    const length = delta.length()
    segment.position.lerpVectors(a, b, 0.5)
    segment.quaternion.setFromUnitVectors(up, delta.normalize())
    for (const color of [core, glow]) {
      const r = width * (color === core ? 1 : 3.2)
      segment.scale.set(r, length + width, r)
      segment.updateMatrix()
      discharge.setMatrixAt(discharge.count, segment.matrix)
      discharge.setColorAt(discharge.count++, color)
    }
  }
  for (let i = arcs.length - 1; i >= 0; i--) {
    const arc = arcs[i]
    arc.life -= dt
    if (arc.life <= 0) {
      arcs.splice(i, 1)
      continue
    }
    const { from, to } = arc
    const spread = Math.min(1.3, from.distanceTo(to) * 0.1)
    let prev = from
    for (let j = 1; j <= 20; j++) {
      const q = from.clone().lerp(to, j / 20)
      if (j < 20) q.addScaledVector(new V(jitter(), jitter(), jitter()), spread)
      beam(prev, q, (0.042 * arc.life) / 0.31)
      if (j % 4 === 2)
        beam(q, q.clone().addScaledVector(new V(jitter(), jitter(), jitter()), spread * 2), 0.015)
      prev = q
    }
  }
  discharge.instanceMatrix.needsUpdate = true
  if (discharge.instanceColor) discharge.instanceColor.needsUpdate = true
}
