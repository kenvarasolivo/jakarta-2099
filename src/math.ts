import * as T from 'three'
export const V = T.Vector3,
  PI = Math.PI,
  TAU = 2 * PI
export type V = T.Vector3
export const clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp,
  damp = T.MathUtils.damp
export const turn = (a: number, b: number, k: number, dt: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-dt * k))
export const forward = (yaw: number, pitch = 0) =>
  new V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
export const heading = (v: V) => Math.atan2(v.x, -v.z)
export function rng(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const tmp = new T.Object3D()
export function transform(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  ry = 0,
  rz = 0,
  rx = 0,
) {
  tmp.position.set(x, y, z)
  tmp.rotation.set(rx, ry, rz, 'YXZ')
  tmp.scale.set(w, h, d)
  tmp.updateMatrix()
  return tmp.matrix
}
export function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')!
}
export function texture(ctx: CanvasRenderingContext2D) {
  const t = new T.CanvasTexture(ctx.canvas)
  t.anisotropy = 4
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(62, 1, 0.14, 4300)
export const clock = { value: 0 }
