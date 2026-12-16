import * as T from 'three'
import { scene, V, PI, camera, rng, clock, transform } from './math'
import { vents } from './world'
import { settings } from './render'
const particles = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 480)
particles.frustumCulled = false
scene.add(particles)
particles.count = 0
type Spark = { p: V; v: V; c: T.Color; life: number; size: number }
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
export function pulse(p: V, radius: number, col = 0x37edff, slash = 0) {
  const r = rings[id++ % rings.length]
  r.age = 0
  r.radius = radius
  r.duration = slash ? 0.17 : 0.51
  r.mesh.position.copy(p)
  r.mesh.position.y += slash ? 1 : 0.21
  r.mesh.visible = true
  r.mesh.rotation.set(PI / 2 + slash, 0, slash)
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
  sparks.forEach(({ p, c, v, size, life }, i) => {
    particles.setMatrixAt(i, transform(p.x, p.y, p.z, size, size * (1 + life * 6), size, 0, v.x, v.z))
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
