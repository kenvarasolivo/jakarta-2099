import * as T from 'three'

// Each feather runs from a shared shoulder spar to a swept, pointed tip.
// Coordinates in the hip frame are span, distance aft and height above the back.
export function makeCape() {
  const vertices: number[] = [],
    colors: number[] = []
  type Point = [number, number, number]
  function triangle(a: Point, b: Point, c: Point, hex: number, strength = 1) {
    const color = new T.Color(hex).multiplyScalar(strength)
    for (const [x, aft, z] of [a, b, c]) {
      vertices.push(x, -aft, z)
      colors.push(color.r, color.g, color.b)
    }
  }
  for (const side of [-1, 1]) {
    const spar = (u: number): Point => [
      side * (0.09 + u * 3.48),
      -0.46 + u * u * 0.91,
      0.19 + 0.35 * Math.sin(u * 4.2) + u * u * 0.73,
    ]
    let previous: Point | undefined
    for (let i = 0; i < 7; i++) {
      const u = i / 7,
        a = spar(u),
        b = spar((i + 1) / 7)
      const tip: Point = [side * (0.43 + i * 0.53), 2.26 - u * 1.14, 0.07 + u * u * 0.64]
      // Recessed fabric joins the blades, leaving the trailing edge split.
      if (previous) {
        const notch: Point = [a[0], a[1] * 0.37 + tip[1] * 0.63, a[2] * 0.37 + tip[2] * 0.63 - 0.06]
        triangle(a, previous, notch, 0x182950)
        triangle(a, notch, tip, 0x304675)
      }
      previous = tip
      const ridge: Point = [(a[0] + b[0]) / 2, a[1] + 0.22, a[2] + 0.092]
      const edge = (f: number): Point => [
        b[0] + (tip[0] - b[0]) * f,
        b[1] + (tip[1] - b[1]) * f,
        b[2] + (tip[2] - b[2]) * f,
      ]
      triangle(a, b, ridge, 0x437597)
      triangle(a, ridge, tip, 0x102344)
      triangle(ridge, b, edge(0.25), 0x233d68)
      triangle(ridge, edge(0.25), edge(0.29), 0x28ebff, 2)
      triangle(ridge, edge(0.29), tip, 0x1b3156)
      const seam: Point = [a[0] + side * 0.045, a[1] + 0.042, a[2] + 0.018]
      triangle(a, seam, tip, 0x25bcff, 1.9)
      triangle(a, b, seam, 0x7affff, 2)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const cape = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }))
  cape.visible = false
  return cape
}
