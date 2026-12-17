import { V, PI, clamp, damp, camera, forward, clock } from './math'
import { settings } from './render'
import { view, p, v, local, hook, actor, hero } from './player'
import { start, cast } from './world'
import { car, transition } from './vehicles'
import { axis, down } from './input'
let len = 4,
  clearance = 10,
  dropRoom = 0,
  baseY = 0
const downRay = new V(0, -1, 0)
export const photo = { yaw: 0, pitch: 0, fov: 57, hide: false }
export function look(dx: number, dy: number, free = false) {
  const a = free ? photo : view
  a.yaw += dx * 0.0023 * settings.sensitivity
  a.pitch = clamp(a.pitch + dy * 0.0021 * (settings.invert ? 1 : -1) * settings.sensitivity, -1.535, 1.42)
  view.orbit = 1.86
}
export function fly(dt: number) {
  const d = forward(photo.yaw, photo.pitch)
    .multiplyScalar(axis('KeyW', 'KeyS'))
    .addScaledVector(forward(photo.yaw + PI / 2), axis('KeyD', 'KeyA'))
  d.y += axis('Space', 'ControlLeft')
  camera.position.addScaledVector(d.normalize(), dt * (down('ShiftLeft') ? 85 : 13))
  camera.position.y = Math.max(0.22, camera.position.y)
  camera.rotation.set(photo.pitch, -photo.yaw, 0, 'YXZ')
  camera.fov = photo.fov
  camera.updateProjectionMatrix()
  actor.root.visible = !photo.hide && !car
  actor.shadow.visible = actor.root.visible && p.y - actor.shadow.position.y < 4
}
export function menuView() {
  const t = clock.value
  camera.position.copy(start).add(new V(-1.23, 1.22, 3.15))
  camera.rotation.set(-0.083, -0.005 - 0.026 * Math.sin(t * 0.24), 0, 'YXZ')
  camera.fov = 52
  camera.updateProjectionMatrix()
  actor.root.visible = true
  actor.root.rotation.y = 0.35
}
export function follow(dt: number, snap = false) {
  const speed = v.length(),
    a = view
  const eye = p.clone()
  const wings = hero.spread * hero.spread * (3 - 2 * hero.spread)
  const goalY = p.y + (car ? 2.14 : 1.32 + 0.54 * wings)
  baseY = snap ? goalY : clamp(damp(baseY, goalY, 29, dt), goalY - 0.36, goalY + 0.44)
  eye.y = baseY
  const pitch = a.pitch
  const extra = Math.min(1.43, speed * 0.024) + (hook?.swing ? 0.69 * (1 - wings) : 0)
  const goal = car ? 7.8 + extra : a.zoom + extra + 1.45 * wings
  len = snap ? goal : damp(len, goal, 6.6, dt)
  // Limit the drop before adding the shoulder offset. A floor hit on the
  // combined ray would pull the camera sideways through the character.
  const drop = Math.max(0, Math.sin(pitch) * len)
  let reach = len
  let orbitPitch = pitch
  if (drop > 0) {
    const floor = cast(eye, downRay, Math.min(eye.y, 2 * len + 0.45), local).length
    const room = Math.max(0.35, floor - 0.45)
    // Ease back out when stepping off a ledge, but respect a landing immediately.
    dropRoom = snap || !dropRoom ? room : Math.min(room, damp(dropRoom, room, 5, dt))
    const ratio = drop / dropRoom
    // Smoothly approach the available drop without a hard stop at the floor.
    const scale = 1 / Math.pow(1 + ratio ** 6, 1 / 6)
    if (car) orbitPitch = Math.asin(Math.sin(pitch) * scale)
    else reach *= scale
  } else dropRoom = 0
  const offset = forward(a.yaw, orbitPitch)
    .multiplyScalar(-reach)
    .addScaledVector(forward(a.yaw + PI / 2), car ? 0 : 0.8 * (1 - wings))
  const max = offset.length()
  offset.normalize()
  // Keep wall recovery separate from zoom so a collision cannot change the
  // next frame's cast direction while the mouse is still.
  const hit = cast(eye, offset, max + 0.055, local, 0.24)
  const limit = hit.target ? hit.length - 0.055 : len + 1
  clearance = snap ? limit : Math.min(limit, damp(clearance, limit, 10, dt))
  const distance = Math.min(max, clearance)
  const destination = eye.addScaledVector(offset, Math.max(0.1, distance))
  destination.y = Math.max(0.27, destination.y)
  if (transition > 0 && !snap) camera.position.lerp(destination, 1 - Math.exp(-dt * 12))
  else camera.position.copy(destination)
  a.kick = damp(a.kick, 0, 10, dt)
  camera.rotation.set(
    clamp(pitch + (settings.shake ? a.kick * Math.sin(clock.value * 41) * 0.18 : 0), -1.535, 1.42),
    -a.yaw,
    0,
    'YXZ',
  )
  const fov = 59 + Math.min(14, speed * 0.27)
  camera.fov = snap ? fov : damp(camera.fov, fov, 6, dt)
  camera.updateProjectionMatrix()
  actor.root.visible = (!car || transition > 0.11) && distance > 0.61
  if (!actor.root.visible) actor.shadow.visible = false
}
