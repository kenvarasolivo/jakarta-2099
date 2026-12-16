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
    if (!(source instanceof T.Mesh) || !source.frustumCulled) return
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
const geometry = new T.BufferGeometry(),
  positions = new T.BufferAttribute(new Float32Array(2 * 3 * 9), 3),
  indices = []
geometry.setAttribute('position', positions)
for (let i = 0; i < 16; i += 2) indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
geometry.setIndex(indices)
const trail = new T.Mesh(
  geometry,
  new T.MeshBasicMaterial({
    color: 0x4cffff,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  }),
)
trail.frustumCulled = false
trail.visible = false
scene.add(trail)
const tip = new V(),
  base = new V()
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
  if (!active || hero.attack <= 0) {
    trail.visible = false
    return
  }
  actor.tip.getWorldPosition(tip)
  base.set(0, 0.27, 0)
  actor.blade.localToWorld(base)
  const a = positions.array
  a.copyWithin(6, 0)
  tip.toArray(a, 0)
  base.toArray(a, 3)
  if (!trail.visible) for (let j = 6; j < a.length; j += 6) a.copyWithin(j, 0, 6)
  trail.visible = true
  positions.needsUpdate = true
}
