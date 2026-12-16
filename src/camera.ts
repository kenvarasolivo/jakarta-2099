import { V, PI, clamp, damp, camera, forward, clock } from './math'
import { settings } from './render'
import { view, p, v, local, hook, actor } from './player'
import { start, cast } from './world'
import { car, transition } from './vehicles'
import { axis, down } from './input'
let len = 4,
  baseY = 0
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
  const goalY = p.y + (car ? 2.14 : 1.32)
  baseY = snap ? goalY : clamp(damp(baseY, goalY, 29, dt), goalY - 0.36, goalY + 0.44)
  eye.y = baseY
  const pitch = a.pitch
  const extra = Math.min(1.43, speed * 0.024) + (hook?.swing ? 0.69 : 0)
  const goal = car ? 7.8 + extra : a.zoom + extra
  len = snap ? goal : damp(len, goal, 6.6, dt)
  const offset = forward(a.yaw, pitch)
    .multiplyScalar(-len)
    .addScaledVector(forward(a.yaw + PI / 2), car ? 0 : 0.8)
  const max = offset.length()
  offset.normalize()
  const distance = cast(eye, offset, max + 0.055, local, 0.155).length - 0.055
  len = Math.min(len, Math.max(0.35, distance))
  const destination = eye.addScaledVector(offset, Math.max(0.1, distance))
  destination.y = Math.max(0.27, destination.y)
  if (transition > 0 && !snap) camera.position.lerp(destination, 1 - Math.exp(-dt * 12))
  else camera.position.copy(destination)
  a.kick = damp(a.kick, 0, 10, dt)
  camera.rotation.set(
    pitch + (settings.shake ? a.kick * Math.sin(clock.value * 41) * 0.18 : 0),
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
