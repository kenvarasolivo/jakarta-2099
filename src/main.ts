import './style.css'
import './hud.css'
import { trails, sampleBlade } from './trails'
import { camera, clock, V, clamp } from './math'
import { buildCity, arena, landmark, start, roofs, patrols, spawn, nearby } from './world'
import { cull } from './materials'
import { hero, p, v, view, actor, wheel, movePlayer, teleport, pose, hook, aim, target } from './player'
import { vehicles, traffic, car, leave, cars, skid, doorPose } from './vehicles'
import { bots, combat, resetCombat, damage, stopped } from './combat'
import { effects, line } from './fx'
import { audio, ambience } from './audio'
import { render, settings, renderer } from './render'
import { el, menu, show, panel, hud, toggle, display, dismiss } from './ui'
import { follow, menuView, fly, look, photo } from './camera'
import { keys, press, clear as clearInput, taps } from './input'
buildCity()
type Mode = 'menu' | 'game' | 'pause' | 'photo' | 'popup'
let mode: Mode = 'menu',
  fromMenu = true,
  defeat = 0
const surface = renderer.domElement
const automation = import.meta.env.DEV && location.search.includes('test')
function capture() {
  if (automation) return
  try {
    surface.requestPointerLock()?.catch(() => {})
  } catch {}
}
function play() {
  clear()
  mode = 'game'
  menu.hidden = panel.hidden = true
  audio(true)
  capture()
  follow(0.016, true)
}
function home() {
  mode = 'menu'
  clear()
  leave(true)
  resetCombat()
  teleport(start)
  defeat = 0
  menu.hidden = false
  panel.hidden = hud.hidden = true
  audio(false)
  line(p)
}
function respawn() {
  leave(true)
  const roof =
    roofs
      .filter((b) => b.w > 18 && b.d > 18 && !patrols.includes(b))
      .sort(
        (a, b) =>
          Math.hypot(p.x - a.x, p.z - a.z, (p.y - a.h) * 0.17) -
          Math.hypot(p.x - b.x, p.z - b.z, (p.y - b.h) * 0.17),
      )[0] || spawn
  const q = new V(roof.x, roof.h, roof.z)
  if (roof === spawn) q.copy(start)
  for (const o of nearby(q, 5)) if (o.inside(q.x, q.z, 0.6) && o.base <= q.y + 0.1) q.y = Math.max(q.y, o.h)
  resetCombat()
  teleport(q)
  defeat = 0
  follow(0.016, true)
}
function back() {
  if (fromMenu) home()
  else pause()
}
function popup(title: string) {
  mode = 'popup'
  show(
    title,
    back,
    play,
    () => {
      respawn()
      play()
    },
    home,
  )
}
function pause() {
  fromMenu = false
  clear()
  audio(false)
  if (document.pointerLockElement) document.exitPointerLock()
  popup('Paused')
  mode = 'pause'
}
el('play').onclick = () => {
  teleport(start, -0.045)
  play()
}
for (const name of ['Controls', 'Settings'])
  el(name === 'Controls' ? 'controls' : 'options').onclick = () => {
    fromMenu = true
    popup(name)
  }
function active() {
  return mode === 'game' || mode === 'photo'
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (e.repeat) return
    if (active()) pause()
    else if ((mode === 'popup' || mode === 'pause') && el('rows').children.length) back()
    else if (mode === 'pause') play()
    return
  }
  if (!active() || e.code === 'F12') return
  e.preventDefault()
  if (e.repeat) return
  if (e.code === 'KeyP') {
    clear()
    if (mode === 'game') {
      Object.assign(photo, { yaw: view.yaw, pitch: view.pitch, fov: camera.fov, hide: !actor.root.visible })
      mode = 'photo'
      hud.hidden = true
      audio(false)
    } else {
      mode = 'game'
      audio(true)
      follow(0.01, true)
    }
  } else if (e.code === 'KeyH') {
    if (mode === 'photo') photo.hide = !photo.hide
    else toggle()
  } else if (e.code === 'KeyG') dismiss()
  else press(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  if (active() && !automation) pause()
})
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && active()) pause()
})
surface.addEventListener('mousedown', (e) => {
  if (!active()) return
  if (!document.pointerLockElement) capture()
  press('Mouse' + e.button)
  e.preventDefault()
})
window.addEventListener('mouseup', (e) => keys.delete('Mouse' + e.button))
window.addEventListener('contextmenu', (e) => e.preventDefault())
window.addEventListener('mousemove', (e) => {
  if (active()) look(e.movementX, e.movementY, mode === 'photo')
})
window.addEventListener(
  'wheel',
  (e) => {
    if (!active()) return
    e.preventDefault()
    if (mode === 'photo') photo.fov = clamp(photo.fov + Math.sign(e.deltaY) * 3, 18, 98)
    else wheel(Math.sign(e.deltaY))
  },
  { passive: false },
)
function clear() {
  clearInput()
  hero.jumpHold = undefined
}
function step(dt: number) {
  if (stopped(dt)) return
  const wt = dt * (hero.slow > 0 ? 0.24 : 1)
  clock.value += wt
  if (hero.hp <= 0) {
    if ((defeat += dt) > 0.77) respawn()
    return
  }
  vehicles(dt, wt)
  if (!car) movePlayer(dt)
  combat(dt, wt)
  if (hero.attack > 0 && !car) {
    pose(dt)
    sampleBlade()
  }
  taps.clear()
}
function draw(dt: number) {
  if (mode === 'game') {
    if (hero.attack <= 0 || car) pose(dt)
    follow(dt)
    doorPose()
    display()
    ambience(dt, p.y, v.length(), !!car, skid)
  } else if (mode === 'menu' || (mode === 'popup' && fromMenu)) {
    clock.value += dt
    vehicles(0, dt)
    pose(dt)
    menuView()
  } else if (mode === 'photo') fly(dt)
  else return
  if (mode !== 'photo') {
    trails(dt, mode === 'game' && !car)
    effects(dt)
    traffic(dt)
  }
  cull()
  render(hero.hp <= 0 ? 2 : hero.hurt, hero.slow > 0 ? 1 : 0)
}
let last = performance.now(),
  accumulator = 0,
  manual = false
function frame(now: number) {
  requestAnimationFrame(frame)
  const dt = clamp((now - last) / 1000, 0, 0.1)
  last = now
  if (manual) return
  if (mode === 'game') {
    accumulator += dt
    while (accumulator >= 1 / 120) {
      step(1 / 120)
      accumulator -= 1 / 120
    }
  }
  draw(dt)
}
requestAnimationFrame(frame)
if (import.meta.env.DEV) {
  Object.assign(window, {
    game: {
      p,
      v,
      view,
      hero,
      arena,
      landmark,
      bots,
      cars,
      roofs,
      damage,
      settings,
      renderer,
      aim,
      clock,
      state: () => ({
        p: p.toArray(),
        v: v.toArray(),
        mode,
        hero,
        hook: hook?.point.toArray(),
        target: target?.point.toArray(),
        car: !!car,
      }),
      manual: (yes = true) => {
        manual = yes
      },
      jump: (x: number, y: number, z: number, yaw = 0, pitch = -0.178) => {
        clear()
        leave(true)
        resetCombat()
        teleport(new V(x, y, z), yaw, pitch)
        follow(0.01, true)
      },
      run: (n = 1, paint = true) => {
        for (let i = 0; i < n; i++) step(1 / 120)
        if (paint) draw(0.016)
      },
      draw: () => draw(0.016),
      press,
      up: (s: string) => keys.delete(s),
      clear,
      look,
    },
  })
}
