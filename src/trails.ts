import * as T from 'three'
import { scene, V } from './math'
import { actor, hero } from './player'
// Retain the joint transforms at a few moments during a dash. All poses share geometry.
const ghosts = Array.from({ length: 5 }, () => {
  const root = new T.Group()
  const mat = new T.MeshBasicMaterial({
    color: 0x33e9ff,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const joints: { source: T.Mesh; copy: T.Mesh }[] = []
  actor.root.traverse((source) => {
    if (!(source instanceof T.Mesh) || source === actor.cape || !source.frustumCulled) return
    const copy = new T.Mesh(source.geometry, mat)
    copy.matrixAutoUpdate = false
    joints.push({ source, copy })
    root.add(copy)
  })
  root.visible = false
  scene.add(root)
  return { root, mat, joints, age: 1 }
})
let cooldown = 0,
  index = 0
// Each row runs from a bright cutting edge to a translucent inner edge.
const rows = 18
const geometry = new T.BufferGeometry()
const positions = new T.BufferAttribute(new Float32Array(rows * 9), 3)
const colors = []
const indices = []
for (let i = 0; i < rows; i++) {
  const fade = (1 - i / rows) ** 2
  for (const power of [4, 1.16, 0]) colors.push(power * fade, power * fade, power * fade)
  if (i === 0) continue
  for (let j = i * 3; j < i * 3 + 2; j++) indices.push(j - 3, j - 2, j, j - 2, j + 1, j)
}
geometry.setAttribute('position', positions)
geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
geometry.setIndex(indices)
const trail = new T.Mesh(
  geometry,
  new T.MeshBasicMaterial({
    vertexColors: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  }),
)
trail.frustumCulled = false
trail.visible = false
scene.add(trail)
const tip = new V(),
  base = new V()
let samples = 0
export function sampleBlade() {
  const phase = 1 - hero.attack / hero.duration
  if (phase < 0.22 || phase > 0.86 || hero.glide) {
    samples = 0
    return
  }
  const heavy = hero.combo === 3
  const a = positions.array
  a.copyWithin(9, 0)
  if (phase <= 0.64 || !samples) {
    actor.tip.getWorldPosition(tip)
    actor.blade.localToWorld(base.set(0, 0.36, 0))
    tip.lerp(base, heavy ? -0.55 : -0.34).toArray(a, 0)
    tip.lerp(base, 0.12).toArray(a, 3)
    base.toArray(a, 6)
  }
  samples = Math.min(samples + 1, heavy ? rows : 12)
  geometry.setDrawRange(0, (samples - 1) * 12)
  positions.needsUpdate = true
  trail.material.color.setHex(heavy ? 0xff286b : hero.combo === 2 ? 0x995aff : 0x23edff)
  trail.material.opacity = 1 - T.MathUtils.smoothstep(phase, 0.59, 0.86)
}
export function trails(dt: number, active: boolean) {
  for (const g of ghosts) {
    g.age += dt
    g.root.visible = active && g.age < 0.22
    g.mat.opacity = 0.21 * (1 - g.age / 0.22)
  }
  cooldown -= dt
  if (active && hero.dash > 0 && hero.cool[0] > 1.35 && cooldown <= 0) {
    const g = ghosts[index++ % ghosts.length]
    g.age = 0
    cooldown = 0.034
    for (const { source, copy } of g.joints) {
      copy.matrix.copy(source.matrixWorld)
      copy.matrixWorldNeedsUpdate = true
    }
  }
  if (!active || hero.attack <= 0) samples = 0
  trail.visible = samples > 1
}
