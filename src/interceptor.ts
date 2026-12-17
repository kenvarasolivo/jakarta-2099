import * as T from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { mesh, part, plate } from './actor'
import { V } from './math'

const armor = 0x182338,
  edge = 0x354865,
  carbon = 0x070b15,
  ice = -0x26dfff,
  red = -0xff1934
const cylinder = new T.CylinderGeometry(1, 1, 1, 16)
export const muzzle = new V(0.83, 1.08, -2.62)

export function interceptor() {
  const root = new T.Group()
  const wheels: T.Group[] = []
  // Each cross section gives longitudinal position, half width, floor and ridge.
  function shell(color: number, x: number, ...sections: number[][]) {
    const points = sections.flatMap(([z, w, y, h]) =>
      [-1, 1].flatMap((s) => [new V(s * w, y, z), new V(s * w * 0.68, h, z)]),
    )
    mesh(root, new ConvexGeometry(points), color, x, 0, 0)
  }
  shell(
    armor,
    0,
    [-2.8, 0.66, 0.28, 0.42],
    [-1.2, 1.27, 0.23, 0.84],
    [1.8, 1.24, 0.25, 1.04],
    [2.5, 0.9, 0.42, 0.88],
  )
  shell(carbon, 0, [-2.88, 0.82, 0.19, 0.27], [-1.9, 1.28, 0.19, 0.32], [2.48, 1, 0.19, 0.41])
  shell(
    0x193958,
    0,
    [-1.4, 0.69, 0.74, 0.76],
    [-0.17, 0.77, 0.84, 1.43],
    [0.69, 0.75, 0.9, 1.44],
    [1.7, 0.64, 0.92, 1],
  )
  shell(armor, 0, [-0.22, 0.55, 1.4, 1.46], [0.72, 0.57, 1.39, 1.48], [1.91, 0.86, 0.92, 1.05])
  for (let i = 0; i < 6; i++)
    plate(root, carbon, 0, 1.41 - i * 0.066, 0.91 + i * 0.18, 1.02 + i * 0.06, 0.065, 0.13).rotation.x = 0.34
  for (const s of [-1, 1]) {
    for (const z of [-1.6, 1.64]) {
      const wheel = part(root, 1.13 * s, 0.52, z)
      wheels.push(wheel)
      for (const [x, r, w, c] of [
        [0, 0.52, 0.52, carbon],
        [0.26, 0.36, 0.06, edge],
        [0.3, 0.29, 0.04, carbon],
        [0.33, 0.115, 0.04, ice],
      ])
        mesh(wheel, cylinder, c, x * s, 0, 0, r, w, r).rotation.z = Math.PI / 2
      for (let j = 0; j < 3; j++)
        plate(wheel, armor, 0.32 * s, 0, 0, 0.03, 0.56, 0.065).rotation.x = (j * Math.PI) / 3
    }
    shell(armor, s * 1.03, [-2.72, 0.27, 0.39, 0.61], [-1.82, 0.4, 0.86, 1.12], [-0.53, 0.32, 0.49, 0.8])
    shell(edge, s * 1.07, [0.15, 0.22, 0.48, 0.6], [1.32, 0.42, 0.81, 1.19], [2.44, 0.36, 0.58, 1.05])
    shell(armor, s * 1.13, [0.56, 0.16, 0.87, 0.96], [2.4, 0.2, 0.91, 1.52], [2.77, 0.07, 1.52, 1.67])
    plate(root, red, s * 1.13, 1.55, 2.7, 0.17, 0.045, 0.12)
    plate(root, carbon, s * 1.21, 0.48, 0, 0.19, 0.38, 1.93)
    plate(root, ice, s * 1.313, 0.34, 0, 0.022, 0.035, 1.93)
    plate(root, ice, s * 1.02, 0.535, -2.717, 0.48, 0.055, 0.036, s * 0.18)
    plate(root, red, s * 0.99, 0.84, 2.455, 0.75, 0.079, 0.08, s * 0.16)
    for (const [z, r, d, c] of [
      [-1.42, 0.155, 1.07, carbon],
      [-2.15, 0.084, 0.86, edge],
      [-2.46, 0.125, 0.31, carbon],
      [-2.54, 0.128, 0.03, ice],
      [-2.62, 0.067, 0.012, carbon],
    ])
      mesh(root, cylinder, c, s * muzzle.x, muzzle.y, z, r, d, r).rotation.x = Math.PI / 2
    for (const [z, r, d, c] of [
      [2.34, 0.32, 0.54, carbon],
      [2.62, 0.26, 0.04, edge],
      [2.65, 0.21, 0.03, -0xff5319],
      [2.68, 0.145, 0.03, carbon],
    ])
      mesh(root, cylinder, c, s * 0.355, 0.61, z, r, d, r).rotation.x = Math.PI / 2
  }
  plate(root, carbon, 0, 0.016, 0, 2.32, 0.02, 4.76)
  return { root, wheels }
}

export function garageScene() {
  const bay = new T.Scene()
  bay.background = new T.Color(0x060b16)
  bay.add(interceptor().root, new T.HemisphereLight(0xcceaff, 0x697698, 1.75))
  const key = new T.DirectionalLight(0xe4f6ff, 2.4)
  key.position.set(4, 6, -3)
  bay.add(key)
  plate(bay, carbon, 0, -0.15, 0, 30, 0.2, 30)
  mesh(bay, cylinder, armor, 0, -0.06, 0, 3.8, 0.12, 3.8)
  mesh(bay, new T.RingGeometry(3.54, 3.57, 96), ice, 0, 0.006, 0).rotation.x = -Math.PI / 2
  for (let i = 0; i < 16; i++) {
    const frame = part(bay, 0, 0, 0)
    frame.rotation.y = (i * Math.PI) / 8
    plate(frame, armor, 0, 2.8, 8, 3.14, 6, 0.22)
    plate(frame, carbon, 1.5, 2.8, 7.8, 0.32, 6, 0.5)
    plate(frame, i % 4 === 0 ? red : ice, 1.5, 2.55, 7.53, 0.065, 4, 0.025)
    plate(frame, edge, 0, 0.001, 5.9, 0.05, 0.01, 4)
    for (let j = 0; j < 4; j++) plate(frame, edge, 0, 1 + j * 0.21, 7.8, 2.5, 0.075, 0.22)
  }
  return bay
}
