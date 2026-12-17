export const shore = -720
export const sites = [
  { x: -150, z: -150, name: 'Stadion GBK', kind: 'stadium' },
  { x: 250, z: 50, name: 'Mal Nusantara', kind: 'mall' },
  { x: -750, z: 450, name: 'Mal Batavia', kind: 'mall' },
  { x: 550, z: -350, name: 'Pasar Malam', kind: 'market' },
  { x: -350, z: 550, name: 'Pasar Senja', kind: 'market' },
  { x: 150, z: -650, name: 'Ancol', kind: 'wheel' },
  { x: 650, z: 550, name: 'Taman Tirta', kind: 'park' },
  { x: -350, z: -450, name: 'Taman Kota', kind: 'park' },
  { x: -150, z: 250, name: 'Taman Menteng', kind: 'park' },
] as const
export type Site = (typeof sites)[number]
export const piers = [-825, -225, 125, 675]

export function drawCoast(c: CanvasRenderingContext2D) {
  c.fillStyle = '#095373'
  c.fillRect(-1200, -1300, 2400, shore + 1300)
  c.fillStyle = '#48c8cc'
  c.fillRect(-1200, shore, 2400, 3)
  for (const x of piers) c.fillRect(x - 6, shore - 80, 12, 80)
  for (const s of sites) {
    c.fillStyle = s.kind === 'park' || s.kind === 'stadium' ? '#237359' : '#985475'
    c.fillRect(s.x - 39, s.z - 39, 78, 78)
  }
}
