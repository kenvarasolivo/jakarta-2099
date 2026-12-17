import { drawCoast } from './geography'
import { camera, clock, canvas, V, TAU } from './math'
import { hero, p, view, target, hook, area, cooldowns } from './player'
import { nightjar, car, available, cars } from './vehicles'
import { bots, locked, radarPatrols } from './combat'
import { settings, resize } from './render'
import { apartment, cast, district, names } from './world'
export const el = (id: string) => document.getElementById(id)!
export const menu = el('menu'),
  panel = el('panel'),
  hud = el('hud')
const controls = [
  [
    'Movement',
    'W A S D|Move',
    'Mouse • Wheel|Look • Zoom',
    'Shift|Sprint • Wall run',
    'Hold Space / E|Charge jump, release to launch',
    'Space|Jump • Double jump',
    'Hold Space|Climb a wall',
    'W S • A D|Climb • Shimmy',
    'Ctrl|Slide • Dive • Descend',
    'C / Alt|Dodge',
    'Shift|Glide in air or at rest / fold',
    'W S / A D|Speed / turn in flight',
    'Q|Pull • Cancel pull',
    'Hold RMB|Swing • Wheel reels cable',
  ],
  [
    'Combat',
    'LMB|Blade combo',
    'R • F|Heavy attack • Parry',
    'MMB|Lock target',
    '1|Phantom Dash',
    'X|Chain Lightning',
    '2|EMP Pulse',
    '3|Temporal Focus',
    'E|Meteor Strike in air',
  ],
  [
    'Driving & camera',
    'E|Enter • Exit car',
    'W S • A D|Throttle • Steer',
    'Space|Handbrake',
    'G|Garage from home',
    'LMB|Nightjar autocannons',
    'M|City map / travel home',
    'B|Lift / leave home / close wardrobe',
    'H|Toggle HUD',
    'Esc|Pause • Resume',
    'P|Toggle photo mode',
    'W A S D • Shift|Fly • Accelerate',
    'Space • Ctrl|Rise • Descend',
    'Wheel • H|Lens • Hide character',
  ],
]
export function show(
  which: string,
  back: () => void,
  resume: () => void,
  respawn: () => void,
  quit: () => void,
) {
  menu.hidden = true
  hud.hidden = true
  panel.hidden = false
  panel.innerHTML = '<article><h2>' + which + '</h2><div id="rows"></div><div id="actions"></div></article>'
  const actions = el('actions'),
    rows = el('rows')
  function button(name: string, fn: () => void, primary = false) {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = fn
    if (primary) b.className = 'primary'
    actions.append(b)
  }
  if (which === 'Paused') {
    button('RESUME', resume, true)
    button('CONTROLS', () => show('Controls', back, resume, respawn, quit))
    button('SETTINGS', () => show('Settings', back, resume, respawn, quit))
    button('ROOFTOP RESPAWN', respawn)
    button('MAIN MENU', quit)
  } else {
    if (which === 'Controls') {
      rows.className = 'columns'
      for (const [title, ...items] of controls)
        rows.innerHTML +=
          '<div><h3>' +
          title +
          '</h3>' +
          items
            .map((x) => '<label><kbd>' + x.split('|')[0] + '</kbd>' + x.split('|')[1] + '</label>')
            .join('') +
          '</div>'
    } else {
      function option(key: keyof typeof settings, title: string, min = 0, max = 1, step = 0.05) {
        const val = settings[key],
          label = document.createElement('label')
        label.innerHTML = title + '<output></output><input>'
        const input = label.querySelector('input')!,
          output = label.querySelector('output')!
        input.type = typeof val === 'boolean' ? 'checkbox' : 'range'
        input.min = String(min)
        input.max = String(max)
        input.step = String(step)
        input.checked = !!val
        input.value = String(+val)
        const update = () => {
          output.innerText =
            typeof val === 'boolean'
              ? ''
              : key === 'quality'
                ? ['Low', 'Medium', 'High'][+input.value]
                : Math.round(+input.value * 100) + '%'
        }
        input.oninput = () => {
          Object.assign(settings, { [key]: typeof val === 'boolean' ? input.checked : +input.value })
          update()
          localStorage.setItem('jkt-options', JSON.stringify(settings))
        }
        input.onchange = resize
        update()
        rows.appendChild(label)
      }
      rows.className = 'settings'
      option('sensitivity', 'Mouse sensitivity', 0.25, 2.5)
      option('volume', 'Master volume')
      option('quality', 'Graphics quality', 0, 2, 1)
      option('resolution', 'Render resolution', 0.5, 1.3, 0.1)
      option('distance', 'View distance', 0.6, 1.5, 0.1)
      option('bloom', 'Bloom')
      option('shake', 'Camera shake')
      option('invert', 'Invert vertical look')
    }
    button('BACK', back, true)
  }
}
hud.innerHTML = `
<div id="health"><b>+</b><div><span id="hp"></span></div><strong id="points"></strong></div>
<div id="region"></div><div id="alt"></div>
<div id="aim"></div><div id="anchor"></div>
<div id="skills">${[['1', 'DASH'], ['2', 'EMP'], ['3', 'FOCUS'], ['E', 'METEOR'], ['X', 'SHOCK']].map(([key, name]) => '<div><kbd>' + key + '</kbd><span>' + name + '</span><u></u></div>').join('')}</div>
<div id="notice"></div><div id="guide"><b>WASD</b> Move &nbsp; <b>SPACE</b> Jump / climb &nbsp; <b>Q</b> Pull &nbsp; <b>RMB</b> Swing &nbsp; <b>SHIFT</b> Glide &nbsp; <b>X</b> Shock &nbsp; <b>LMB</b> Strike &nbsp; <b>G</b> Dismiss</div>
<div id="speed"></div><div id="markers"></div>`
const map = canvas(300, 300)
hud.append(map.canvas)
hud.insertAdjacentHTML('beforeend', '<div id="mapKey"><kbd>M</kbd> CITY MAP</div><div id="lift"></div>')
export function atLift() {
  return !car && hero.ground && p.distanceTo(apartment) < 2.6
}
const markers = Array.from({ length: 8 }, () => {
  const bar = document.createElement('div')
  el('markers').append(bar)
  return bar
})
let zone = -1,
  timer = 0
export let hidden = false,
  guide = !localStorage.getItem('jkt-guide')
export function toggle() {
  hidden = !hidden
}
export function dismiss() {
  guide = false
  localStorage.setItem('jkt-guide', '1')
}
function project(a: HTMLElement, q: V) {
  const pos = q.clone().project(camera)
  a.hidden = pos.z > 1 || pos.z < -1 || Math.abs(pos.x) > 0.995 || Math.abs(pos.y) > 0.995
  a.style.left = (pos.x * 0.5 + 0.5) * 100 + '%'
  a.style.top = (0.5 - pos.y * 0.5) * 100 + '%'
}
function enemyMarker(x: number, z: number, height: number, active: boolean) {
  const dx = x - p.x,
    dz = z - p.z
  const distance = Math.hypot(dx, dz)
  // Keep contacts clear of the player arrow and inside the circular bezel.
  const radius = Math.max(23, Math.min(135, distance))
  const angle = Math.atan2(dz, dx) - view.yaw
  const c = map
  c.save()
  c.translate(150 + radius * Math.cos(angle), 150 + radius * Math.sin(angle))
  c.beginPath()
  if (Math.abs(height - p.y) > 5) {
    const sign = height > p.y ? -1 : 1
    c.moveTo(0, sign * 8)
    c.lineTo(8, -sign * 6)
    c.lineTo(-8, -sign * 6)
    c.closePath()
  } else c.arc(0, 0, 6, 0, TAU)
  c.lineWidth = 6
  c.strokeStyle = '#220d20'
  c.stroke()
  c.fillStyle = active ? '#ff455d' : '#220d20'
  c.fill()
  c.lineWidth = 3
  c.strokeStyle = active ? '#ff929e' : '#ff5269'
  c.stroke()
  c.restore()
}
function radar() {
  const c = map
  c.fillStyle = '#06162b'
  c.fillRect(0, 0, 300, 300)
  c.save()
  c.translate(150, 150)
  c.rotate(-view.yaw)
  c.translate(-p.x, -p.z)
  drawCoast(c)
  for (const b of area)
    if (b.roof) {
      c.fillStyle = b.h > p.y ? '#385976' : '#203b56'
      c.fillRect(b.min.x, b.min.z, b.w, b.d)
      c.strokeStyle = '#4b7093'
      c.strokeRect(b.min.x, b.min.z, b.w, b.d)
    }
  c.fillStyle = '#ffc65b'
  if (p.y < 23) for (const a of cars) if (a.parked && a !== car) c.fillRect(a.pos.x - 3, a.pos.z - 4, 6, 8)
  c.restore()
  for (const zone of radarPatrols) enemyMarker(zone.x, zone.z, zone.h, false)
  for (const b of bots) if (b.slot >= 0) enemyMarker(b.pos.x, b.pos.z, b.pos.y, true)
  const angle = Math.atan2(apartment.z - p.z, apartment.x - p.x) - view.yaw
  const r = Math.min(131, Math.max(30, Math.hypot(apartment.x - p.x, apartment.z - p.z)))
  c.save()
  c.translate(150 + r * Math.cos(angle), 150 + r * Math.sin(angle))
  c.fillStyle = '#ffcb62'
  c.beginPath()
  c.moveTo(-13, 0)
  c.lineTo(0, -12)
  c.lineTo(13, 0)
  c.lineTo(10, 0)
  c.lineTo(10, 10)
  c.lineTo(-10, 10)
  c.lineTo(-10, 0)
  c.closePath()
  c.strokeStyle = '#06162b'
  c.lineWidth = 4
  c.stroke()
  c.fill()
  c.restore()
  c.fillStyle = '#65fff4'
  c.beginPath()
  c.moveTo(150, 133)
  c.lineTo(162, 164)
  c.lineTo(150, 159)
  c.lineTo(138, 164)
  c.fill()
}
export function display() {
  hud.hidden = hidden
  if (hidden) return
  const d = district(p.x, p.z)
  if (d !== zone) {
    zone = d
    timer = clock.value + 4
    el('region').textContent = names[d]
  }
  el('region').style.opacity = timer < clock.value ? '0' : '1'
  radar()
  const lift = el('lift')
  lift.hidden = true
  if (p.distanceTo(apartment) < 40 && p.y > 181 && !car) {
    project(lift, apartment.clone().add(new V(0, 2.45, 0)))
    lift.textContent = atLift()
      ? '[ B ] ENTER HOME'
      : 'HOME  /  ' + Math.round(p.distanceTo(apartment)) + ' M'
  }
  el('guide').hidden = !guide || hero.glide || !!car
  el('notice').classList.toggle('driving', !!car)
  el('hp').style.width = hero.hp + '%'
  el('points').textContent = Math.ceil(hero.hp).toString()
  el('alt').textContent = Math.round(p.y) + ' M  /  ' + names[d].toUpperCase()
  el('skills').hidden = !!car
  ;[...el('skills').children].forEach((a, i) => {
    const level = 1 - hero.cool[i] / cooldowns[i]
    a.querySelector('u')!.style.width = 100 * level + '%'
    a.className = level < 1 ? 'charging' : ''
  })
  el('speed').textContent = car ? Math.round(Math.abs(car.speed) * 3.6) + ' KM/H' : ''
  el('notice').textContent = car
    ? car === nightjar
      ? 'NIGHTJAR     HOLD LMB   FIRE     E   EXIT'
      : 'E   EXIT VEHICLE'
    : hero.jumpHold && hero.jumpCharge >= (hero.jumpHold.key === 'Space' ? 0.01 : 0.15)
      ? `JUMP   ${Math.round(hero.jumpCharge * 100)}%     RELEASE ${hero.jumpHold.key === 'Space' ? 'SPACE' : 'E'} TO LAUNCH`
      : hero.glide
        ? 'W / S   SPEED     A / D   TURN     CTRL   DIVE     SHIFT   FOLD'
        : available && hero.ground && p.y < 2
          ? 'E   DRIVE'
          : hook?.swing
            ? 'CTRL / WHEEL   REEL     SHIFT   GLIDE'
            : hero.mode === 'climb'
              ? 'W / S   CLIMB      SPACE   LEAP'
              : hero.slow > 0
                ? 'TEMPORAL FOCUS'
                : ''
  el('aim').hidden = !!car
  const a = hook || target
  if (a && !car) project(el('anchor'), a.point)
  else el('anchor').hidden = true
  let i = 0
  for (const b of bots)
    if (b.slot >= 0 && b.pos.distanceTo(p) < 30 && !car) {
      const marker = b.pos.clone().add(new V(0, [0, 2.35, 2.85, 0.9, 2.45][b.type], 0))
      const delta = marker.clone().sub(camera.position)
      if (cast(camera.position, delta.clone().normalize(), delta.length(), area).target) continue
      const m = markers[i++]
      project(m, marker)
      m.dataset.attack = b.pattern.name
      m.style.setProperty('--life', (100 * b.hp) / b.max + '%')
      m.className =
        b.wind > 0 ? 'danger' : b.stun > 0.4 ? 'stunned' : b.stun > 0 ? 'hit' : locked === b ? 'locked' : ''
    }
  for (; i < markers.length; i++) markers[i].hidden = true
}
