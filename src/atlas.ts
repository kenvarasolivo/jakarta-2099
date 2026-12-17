import { drawCoast, sites } from './geography'
import { canvas, clamp } from './math'
import { p, view } from './player'
import { apartment, limit, names, patrols, roofs, district } from './world'

export function cityMap(panel: HTMLElement, travel: () => void, close: () => void) {
  panel.innerHTML = `<div class="atlas"><aside><small>JAKARTA &nbsp; / &nbsp; 2099</small><h2>City map</h2>
 <h3>▲ &nbsp; ${names[district(p.x, p.z)]}</h3>
 <p>Altitude &nbsp; ${Math.round(p.y)} m</p>
 <p class="patrol">◇ &nbsp; Nearby patrols / zoom for all</p>
 <hr><strong>HOME &nbsp; / &nbsp; 18A</strong>
 <p>Sudirman Central · ${Math.round(p.distanceTo(apartment))} m</p>
 <button class="primary">TRAVEL HOME</button>
 <button>BACK &nbsp; [ M ]</button>
 <p>Scroll to zoom · Drag to pan</p></aside></div>`
  const [home, back] = panel.querySelectorAll('button')
  home.onclick = travel
  back.onclick = close
  const c = canvas(1400, 1400),
    map = c.canvas
  map.setAttribute('aria-label', 'North-up city map')
  panel.firstElementChild!.append(map)
  let scale = 700 / limit,
    x = 0,
    z = 0
  const X = (n: number) => 700 + (n - x) * scale,
    Z = (n: number) => 700 + (n - z) * scale
  function paint() {
    const bound = limit - 700 / scale
    x = clamp(x, -bound, bound)
    z = clamp(z, -bound, bound)
    c.fillStyle = '#061426'
    c.fillRect(0, 0, 1400, 1400)
    c.save()
    c.translate(X(0), Z(0))
    c.scale(scale, scale)
    drawCoast(c)
    c.restore()
    for (const b of roofs) {
      c.fillStyle = ['#285473', '#463c67', '#235257', '#353f61', '#184466'][district(b.x, b.z)]
      c.fillRect(X(b.min.x), Z(b.min.z), b.w * scale, b.d * scale)
    }
    c.strokeStyle = '#ff5269'
    c.lineWidth = 3
    for (const b of patrols) {
      if (scale < 1.2 && Math.hypot(b.x - p.x, b.z - p.z) > 250) continue
      c.save()
      c.translate(X(b.x), Z(b.z))
      c.rotate(Math.PI / 4)
      c.strokeRect(-6, -6, 12, 12)
      c.restore()
    }
    c.textAlign = 'center'
    c.lineWidth = 9
    c.strokeStyle = '#041120'
    c.fillStyle = '#d2eaff'
    c.font = '600 29px "Chakra Petch"'
    ;[
      [-25, -285],
      [660, -120],
      [240, 680],
      [-700, 150],
      [-460, -650],
    ].forEach(([a, b], i) => {
      const title = names[i].toUpperCase()
      c.strokeText(title, X(a), Z(b))
      c.fillText(title, X(a), Z(b))
    })
    c.save()
    c.font = '600 23px "Chakra Petch"'
    for (const s of [
      ...sites,
      { x: 150, z: -150, name: 'Monas' },
      { x: 0, z: -870, name: 'TELUK JAKARTA' },
    ]) {
      c.strokeText(s.name, X(s.x), Z(s.z))
      c.fillText(s.name, X(s.x), Z(s.z))
    }
    c.restore()
    c.save()
    c.translate(X(apartment.x), Z(apartment.z))
    c.strokeStyle = c.fillStyle = '#ffcb62'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-64, 64)
    c.lineTo(-136, 64)
    c.stroke()
    c.fillRect(-191, 42, 128, 47)
    c.fillStyle = '#08182a'
    c.fillText('HOME', -127, 76)
    c.restore()
    c.save()
    c.translate(X(p.x), Z(p.z))
    c.rotate(view.yaw)
    c.beginPath()
    c.moveTo(0, -26)
    c.lineTo(19, 22)
    c.lineTo(0, 14)
    c.lineTo(-19, 22)
    c.closePath()
    c.stroke()
    c.fillStyle = '#57fff4'
    c.fill()
    c.restore()
    c.strokeText('↑ N', 1340, 60)
    c.fillText('↑ N', 1340, 60)
  }
  function overHome(e: MouseEvent) {
    const dx = (e.offsetX * 1400) / map.clientWidth - X(apartment.x)
    const dz = (e.offsetY * 1400) / map.clientHeight - Z(apartment.z)
    return dx >= -191 && dx <= -63 && dz >= 42 && dz <= 89
  }
  let selected = false
  map.onclick = (e) => {
    if (selected && overHome(e)) travel()
  }
  map.onwheel = (e) => {
    e.preventDefault()
    const old = scale
    scale = clamp(scale * Math.exp(-e.deltaY * 0.002), 700 / limit, 6)
    const shift = (1400 / map.clientWidth) * (1 / old - 1 / scale)
    x += (e.offsetX - map.clientWidth / 2) * shift
    z += (e.offsetY - map.clientHeight / 2) * shift
    paint()
  }
  map.onpointerdown = (e) => {
    selected = overHome(e)
    map.setPointerCapture(e.pointerId)
  }
  map.onpointermove = (e) => {
    map.style.cursor = overHome(e) ? 'pointer' : 'grab'
    if (!map.hasPointerCapture(e.pointerId)) return
    selected = false
    x -= (e.movementX * 1400) / map.clientWidth / scale
    z -= (e.movementY * 1400) / map.clientHeight / scale
    paint()
  }
  paint()
}
