import { shore } from './geography'
import { V, PI, damp, turn, heading, forward, clamp, clock } from './math'
import { start, limit, nearby, cast, Block } from './world'
import { down, tap, axis } from './input'
import { Actor } from './actor'
import { burst, line, pulse } from './fx'
import { tone, impact } from './audio'
export const actor = new Actor(),
  p = start.clone(),
  v = new V()
export const view = { yaw: 0, pitch: -0.178, zoom: 4.15, kick: 0, orbit: 0 }
const spaceChargeDelay = 0.125
type JumpHold = { key: 'Space' | 'KeyE'; elapsed: number }
export const hero = {
  hp: 100,
  inv: 0,
  land: 0,
  roll: false,
  hurt: 0,
  ground: true,
  jumpHold: undefined as JumpHold | undefined,
  get jumpCharge() {
    const hold = this.jumpHold
    if (!hold) return 0
    const delay = hold.key === 'Space' ? spaceChargeDelay : 0
    return clamp(hold.elapsed - delay, 0, 1)
  },
  mode: '',
  dash: 0,
  slide: 0,
  slow: 0,
  slam: false,
  glide: false,
  bank: 0,
  spread: 0,
  guard: 0,
  attack: 0,
  duration: 0,
  combo: 0,
  face: 0,
  cool: [0, 0, 0, 0, 0],
  lock: false,
  quiet: 0,
}
export const cooldowns = [1.65, 7, 10, 3.8, 4]
export let local = nearby(p, 16),
  area = nearby(p, 250)
let center = p.clone(),
  localCenter = p.clone()
export function refresh(force = false) {
  if (force || Math.abs(center.x - p.x) + Math.abs(center.z - p.z) > 20) {
    area = nearby(p, 269)
    center.copy(p)
  }
  if (force || Math.abs(localCenter.x - p.x) + Math.abs(localCenter.z - p.z) > 5) {
    local = nearby(p, 23)
    localCenter.copy(p)
  }
}
type Anchor = { b: Block; point: V; top: boolean }
export let target: Anchor | undefined,
  hook: (Anchor & { swing: boolean; age: number; len: number; slack: number; lift?: V }) | undefined
let climb: Block | undefined,
  normal = new V(),
  coyote = 0.12,
  queued = 0,
  airJump = true,
  detach = 0,
  step = 0,
  wallTime = 0
export const eye = () => p.clone().add(new V(0, 1.21, 0))
export function direction() {
  return forward(view.yaw)
    .multiplyScalar(axis('KeyW', 'KeyS'))
    .addScaledVector(forward(view.yaw + PI / 2), axis('KeyD', 'KeyA'))
    .normalize()
}
export function aim(swing = false) {
  const o = eye(),
    dir = forward(view.yaw, swing ? clamp(view.pitch, -0.06, 0.87) : view.pitch)
  let best = swing ? 1.95 : 0.255,
    result: Anchor | undefined
  function consider(b: Block, point: V, top: boolean, bonus = 0) {
    const delta = point.clone().sub(o),
      d = delta.length()
    if (d < 3 || d > 246 || (swing && delta.y < 6)) return
    const angle = Math.acos(clamp(delta.normalize().dot(dir), -1, 1))
    let cost =
      angle + (swing ? Math.abs(d - 80) * 0.004 + Math.max(0, 0.39 - delta.y) * 1.6 : d * 0.00085) - bonus
    if (cost > best) return
    if (cast(o, delta, d - 0.52, area).target) return
    best = cost
    result = { b, point, top }
  }
  if (!swing) {
    const hit = cast(o, dir, 246, area)
    // When hanging close to a facade, allow another cast up the same surface.
    if (hit.target && dir.y > 0.36 && hit.length < 16) {
      const b = hit.target
      const y = Math.min(b.h, p.y + 140)
      if (y > o.y + 2) return { b, point: new V(hit.point.x, y, hit.point.z), top: y === b.h }
    }
    if (
      hit.target &&
      hit.length > 2.2 &&
      hit.point.y > hit.target.base + 0.01 &&
      !(hit.target.inside(p.x, p.z) && p.y >= hit.target.h)
    ) {
      const b = hit.target,
        top = b.h - hit.point.y < Math.min(11, 2 + hit.length * 0.13)
      if (top) hit.point.y = b.h
      result = { b, point: hit.point, top }
      best = top ? 0.035 : 0.105
    }
  }
  for (const b of area) {
    if (b.h < 5 || (b.inside(p.x, p.z, 0.12) && p.y >= b.h - 0.4)) continue
    const q = new V(clamp(p.x, b.min.x, b.max.x), b.h, clamp(p.z, b.min.z, b.max.z))
    if (swing) {
      const range = Math.hypot(q.x - p.x, q.z - p.z)
      q.y = Math.min(b.h, o.y + Math.max(28, range * 0.75))
      consider(b, q, q.y === b.h, 0.13)
    } else {
      if (dir.y < -0.035 && b.roof && b.h < p.y - 2) {
        const dest = o.clone().addScaledVector(dir, (b.h - o.y) / dir.y)
        dest.x = clamp(dest.x, b.min.x + 2, b.max.x - 2)
        dest.z = clamp(dest.z, b.min.z + 2, b.max.z - 2)
        consider(b, dest, true, 0.145)
      }
      consider(b, q, true, 0.089)
      if (!result && b.h > p.y + 3) {
        q.y = clamp(o.y + Math.max(0, dir.y) * o.distanceTo(q), b.base, b.h)
        consider(b, q, false)
      }
    }
  }
  return result
}
export function release() {
  if (hook) {
    tone(680, 140, 0.19, 0.22, 0, true)
    hook = undefined
  }
}
export function wheel(delta: number) {
  if (hook?.swing) {
    hook.len = clamp(hook.len + delta * 5, 4, 245)
    hook.slack = delta > 0 ? 0.66 : 0
  } else view.zoom = clamp(view.zoom + delta * 0.52, 2.1, 9)
}
function attach(swing: boolean) {
  const a = aim(swing)
  if (!a) return
  const d = a.point.distanceTo(p)
  hero.glide = false
  hook = { ...a, swing, len: d, age: 0, slack: 0 }
  climb = undefined
  hero.ground = false
  hero.slam = false
  hero.slide = hero.dash = hero.land = 0
  airJump = true
  if (swing) {
    const launch = forward(view.yaw)
    launch.multiplyScalar(Math.max(0, 22 - v.dot(launch)))
    launch.y = Math.max(0, 9 - v.y)
    hook.lift = launch
  }
  tone(360, 1430, 0.22, 0.33, 0, true)
  tone(1260, 430, 0.29, 0.12)
  burst(a.point)
}
function latch(b: Block, n: V) {
  hero.glide = false
  climb = b
  normal.copy(n)
  v.set(0, 0, 0)
  release()
  airJump = true
  hero.ground = false
  hero.face = heading(n.clone().negate())
  hero.mode = 'climb'
  tone(320, 130, 0.2, 0.125)
}
function wallNormal(b: Block) {
  const point = new V(clamp(p.x, b.min.x, b.max.x), p.y, clamp(p.z, b.min.z, b.max.z))
  const a = p.clone().sub(point)
  if (Math.abs(a.x) > Math.abs(a.z)) a.z = 0
  else a.x = 0
  return a.normalize()
}
function mount(b: Block, n: V) {
  const x = clamp(p.x - n.x * 1.12, b.min.x + 0.45, b.max.x - 0.45),
    z = clamp(p.z - n.z * 1.12, b.min.z + 0.45, b.max.z - 0.45)
  for (const other of local)
    if (other !== b && other.inside(x, z, 0.36) && other.h > b.h && other.base < b.h + 1.85) return false
  p.set(x, b.h, z)
  v.copy(n).multiplyScalar(-3)
  hero.ground = true
  hero.land = 0.12
  hero.roll = false
  hero.mode = ''
  climb = undefined
  airJump = true
  release()
  return true
}
function jump(airDirection?: V) {
  queued = coyote = 0
  hero.ground = false
  hero.land = 0
  hero.slide = 0
  tone(240, 670, 0.24, 0.17, 0, true)
  if (airDirection) {
    airJump = false
    // Reward an early second tap without slowing a charged launch or swing.
    v.y = Math.max(v.y, 16.5 + clamp(v.y * 0.25, 0, 3.5))
    if (airDirection.lengthSq()) {
      const horizontal = new V(v.x, 0, v.z)
      const speed = horizontal.length()
      const target = Math.max(speed, clamp(speed + 3, 10, 17))
      const correction = airDirection.clone().multiplyScalar(target).sub(horizontal)
      v.add(correction.clampLength(0, 11))
    }
    burst(p)
    pulse(p, 2)
    tone(230, 750, 0.2, 0.1)
  } else v.y = 11.1
}
export let landedStrike = false
function land(speed: number) {
  hero.glide = false
  landedStrike = hero.slam
  if (speed > 4 || hero.slam) {
    hero.roll = speed > 18 && !hero.slam && Math.hypot(v.x, v.z) > 5
    hero.land = hero.roll ? 0.43 : clamp(speed * 0.009, 0.09, 0.38)
    view.kick = Math.min(0.27, speed * 0.004)
    impact(clamp(speed / 30, 0.2, 1.2))
    if (speed > 18 || hero.slam) {
      burst(p, 0x68dfff, 48, 9)
      pulse(p, hero.slam ? 14 : 4)
    }
  }
  hero.ground = true
  airJump = true
  wallTime = 0
  hero.slam = false
}
const radius = 0.41
function collide(dt: number, move: V) {
  // Resolve each horizontal axis before testing the swept vertical interval.
  const wasGround = hero.ground
  hero.ground = false
  for (const a of ['x', 'z'] as const) {
    const delta = v[a] * dt
    if (!delta) continue
    p[a] = clamp(p[a] + delta, -limit, limit)
    for (const b of local) {
      if (!b.inside(p.x, p.z, radius) || b.h <= p.y + 0.001 || b.base >= p.y + 1.73) continue
      if (wasGround && b.h - p.y < 0.55) {
        p.y = b.h
        continue
      }
      if (wasGround && b.h - p.y < 1.88 && down('ShiftLeft')) {
        v.y = 11
        hero.mode = 'vault'
      }
      p[a] = delta > 0 ? b.min[a] - radius : b.max[a] + radius
      v[a] = 0
    }
  }
  let floor = clamp((p.z - shore) * 0.14, -1.15, 0),
    ceiling = 9999
  for (const b of local)
    if (b.inside(p.x, p.z, radius - 0.001)) {
      if (b.h <= p.y + 0.001) floor = Math.max(floor, b.h)
      else if (b.base >= p.y + 1.73 - 0.001) ceiling = Math.min(ceiling, b.base - 1.73)
    }
  p.y += v.y * dt
  if (p.y <= floor && v.y <= 0) {
    p.y = floor
    if (!wasGround) land(-v.y)
    hero.ground = true
    v.y = 0
  }
  if (p.y > ceiling) {
    p.y = ceiling
    v.y = Math.min(v.y, 0)
  }
  if (detach <= 0 && !hero.slam)
    for (const b of local) {
      if (!b.inside(p.x, p.z, 0.72) || b.h <= p.y + 0.05 || b.base > p.y + 1.3) continue
      const n = wallNormal(b)
      if (n.lengthSq() === 0) continue
      if (hook) continue
      const edge = b.h - p.y < 1.56 && !hero.ground && v.y <= 0 && move.dot(n) < -0.4
      if (down('Space') || edge) {
        latch(b, n)
        queued = 0
        return
      }
      if (
        !hero.ground &&
        down('ShiftLeft') &&
        Math.abs(move.dot(n)) < 0.67 &&
        move.lengthSq() &&
        !hero.glide &&
        wallTime < 1.14
      ) {
        wallTime += dt
        hero.mode = 'wall'
        v.y = Math.max(v.y, wallTime < 0.28 ? 3 : -1.6)
        airJump = true
      }
    }
}
function climbing(dt: number, b: Block) {
  let up = down('ControlLeft') || down('KeyS') ? -1 : down('Space') || down('KeyW') ? 1 : 0
  const side = axis('KeyD', 'KeyA'),
    tangent = new V(-normal.z, 0, normal.x)
  if (queued > 0) {
    climb = undefined
    detach = 0.33
    v.copy(normal).multiplyScalar(10)
    jump()
    return
  }
  if (up > 0 && p.y >= b.h - 1.36) {
    if (mount(b, normal)) return
    up = 0
  }
  const q = p.clone().addScaledVector(tangent, side * 5 * dt)
  if (normal.x) q.z = clamp(q.z, b.min.z + 0.08, b.max.z - 0.08)
  else q.x = clamp(q.x, b.min.x + 0.08, b.max.x - 0.08)
  q.y = Math.max(0, p.y + up * dt * (down('ShiftLeft') ? 15 : 8.6))
  for (const o of local)
    if (o !== b && o.inside(q.x, q.z, 0.397) && o.h > q.y && o.base < q.y + 1.75) {
      if (up < 0) {
        climb = undefined
        detach = 0.22
      }
      return
    }
  p.copy(q)
  hero.mode = 'climb'
  if (p.y <= b.base && up < 0) {
    climb = undefined
    detach = 0.3
  }
}
export function movePlayer(dt: number) {
  refresh()
  const h = hero,
    m = direction(),
    sprint = down('ShiftLeft') || down('ShiftRight')
  landedStrike = false
  h.mode = ''
  h.land = Math.max(0, h.land - dt)
  h.dash -= dt
  h.slide -= dt
  queued -= dt
  detach -= dt
  coyote = h.ground ? 0.12 : coyote - dt

  const shift = tap('ShiftLeft') || tap('ShiftRight')
  const canLaunch = !h.ground || (!m.lengthSq() && !down('Space') && !down('ControlLeft'))
  if (shift && canLaunch && !climb && !h.slam) {
    h.glide = !h.glide
    if (h.glide) {
      release()
      climb = undefined
      if (h.ground) jump()
      h.slide = h.dash = h.land = queued = coyote = 0
      detach = 0.24

      tone(180, 920, 0.36, 0.28, 0, true)
    } else tone(620, 120, 0.23, 0.16, 0, true)
  }
  const pressedE = tap('KeyE')
  // Grounded jumps wait for release. Air and wall jumps stay immediate.
  if (tap('Space')) {
    if (h.ground && !hook && !climb && !h.glide && h.dash <= 0 && h.slide <= 0)
      h.jumpHold = { key: 'Space', elapsed: 0 }
    else queued = 0.15
    h.glide = false
  } else if (pressedE && h.ground && !h.jumpHold) {
    h.jumpHold = { key: 'KeyE', elapsed: 0 }
  }
  if (tap('KeyQ')) {
    if (hook && !hook.swing) release()
    else attach(false)
  }
  if (tap('Mouse2') || (down('Mouse2') && !h.glide && !hook && Math.floor(clock.value * 120) % 10 === 0))
    attach(true)
  if (hook?.swing && !down('Mouse2')) release()
  const power = tap('Digit1') && h.cool[0] <= 0
  if (power || (tap('AltLeft') && h.inv <= 0) || (tap('KeyC') && h.inv <= 0)) {
    h.glide = false
    const dash = power
    if (dash) h.cool[0] = cooldowns[0]
    h.inv = h.dash = dash ? 0.205 : 0.26
    h.slide = 0
    v.copy(m.lengthSq() ? m : forward(view.yaw)).multiplyScalar(dash ? 54 : 19)
    h.face = heading(v)
    climb = undefined
    detach = 0.2
    release()
    pulse(p, 1.32)
    tone(2300, 160, 0.41, 0.38, 0, true)
  }
  if (!h.ground && pressedE && h.cool[3] <= 0) {
    h.glide = false
    h.slam = true
    h.cool[3] = cooldowns[3]
    release()
    climb = undefined
    v.y = -78
    tone(790, 70, 0.52, 0.45)
  }
  if (climb) {
    h.jumpHold = undefined
    h.spread = 0
    climbing(dt, climb)
    return
  }
  if (tap('ControlLeft') && sprint && h.ground) {
    h.slide = 0.65
    v.copy(m.lengthSq() ? m : forward(h.face)).multiplyScalar(18)
    tone(760, 90, 0.52, 0.42, 0, true)
  }
  if (queued > 0 && !h.slam) {
    if (hook) release()
    if (coyote > 0) jump()
    else if (airJump) jump(m)
  }
  const hold = h.jumpHold
  if (!h.ground || hook || h.glide || h.dash > 0 || h.slide > 0) {
    h.jumpHold = undefined
  } else if (hold) {
    const charge = h.jumpCharge
    if (down(hold.key)) {
      hold.elapsed += dt
      if (h.jumpCharge > 0) h.mode = 'charge'
      if (charge < 1 && h.jumpCharge === 1) tone(660, 1320, 0.18, 0.16)
    } else {
      h.jumpHold = undefined
      if (hold.key === 'Space' || charge >= 0.15) {
        jump()
        v.y += 47 * charge
        if (charge >= 0.15) {
          detach = 0.24
          pulse(p, 2 + 5 * charge)
          burst(p, 0x68dfff, 32, 12 * charge)
        }
      }
    }
  }
  if (hook) {
    const a = hook
    a.age += dt
    if (a.swing) {
      h.mode = 'swing'
      const towards = a.point.clone().sub(p)
      const d = towards.length()
      towards.normalize()
      // Ease into the boost even when starting from a standstill.
      if (a.lift) {
        const u = clamp(a.age / 0.24, 0, 1)
        v.addScaledVector(a.lift, (6 * u * (1 - u) * dt) / 0.24)
        if (u === 1) a.lift = undefined
      }
      v.y -= 28 * dt
      v.addScaledVector(m, dt * 29)
      // A unilateral rope removes only outward speed, with a bounded winch correction.
      a.slack -= dt
      a.len = Math.max(5, Math.min(a.slack > 0 ? 245 : d + 1.6, a.len - (down('ControlLeft') ? 23 : 3) * dt))
      const radial = v.dot(towards),
        tension = clamp((d - a.len) * 10, -90, 26)
      if (radial < tension) v.addScaledVector(towards, Math.min(tension - radial, 120 * dt))
      v.clampLength(0, 74)
    } else {
      h.mode = 'pull'
      const delta = a.point.clone().sub(p)
      if (a.top) delta.y += 2.4
      const distance = delta.length()
      const ramp = clamp(a.age / 0.18, 0, 1)
      const desired = delta.normalize().multiplyScalar(clamp(a.len * 1.6, 36, 71))
      // Clear the takeoff ledge even when aiming down.
      desired.y += Math.max(0, 12 - desired.y) * Math.max(0, 1 - a.age / 0.22)
      v.lerp(desired, 1 - Math.exp(-dt * 10 * ramp))
      v.addScaledVector(m, dt * 55)
      // Let go before collision can remove the incoming speed.
      const speed = v.length()
      if (distance < clamp(speed * 0.065, 1, 4.5) && (!a.top || p.y >= a.b.h)) {
        if (!a.top) {
          const n = wallNormal(a.b)
          v.addScaledVector(n, -Math.min(0, v.dot(n)))
          v.y = Math.max(v.y, speed * 0.65)
        } else {
          v.y = Math.max(v.y, speed * 0.23)
        }
        v.setLength(speed)
        detach = 0.28
        release()
        h.mode = ''
      } else if (a.age > 5) release()
    }
  } else if (h.glide) {
    h.mode = 'glide'
    const steer = axis('KeyD', 'KeyA')
    const throttle = axis('KeyW', 'KeyS')
    const dive = down('ControlLeft')
    view.yaw += steer * dt * (2.1 - throttle * 0.4)
    h.bank = damp(h.bank, -steer * 0.51, 7, dt)
    const course = forward(view.yaw)
    const speed = dive ? 48 : 26 + throttle * 14
    const response = 2 + 4 * h.spread
    v.x = damp(v.x, course.x * speed, response, dt)
    v.z = damp(v.z, course.z * speed, response, dt)
    const sink = dive ? 25 : 5.2 + throttle * 1.4
    const vertical = damp(v.y, -sink, v.y > 0 && !dive ? 2 : 7, dt)
    v.y += clamp(vertical - v.y, -65 * dt, 85 * dt)
  } else if (h.dash > 0) {
    h.mode = 'slide'
    burst(p, 0x28eeff, 3, 2)
  } else {
    if (h.slide > 0 && h.ground) {
      h.mode = 'slide'
      v.multiplyScalar(Math.exp(-dt * 1.52))
    } else {
      const speed = (p.y < -0.6 ? 4 : sprint ? 13.8 : 6.7) * (h.guard > 0 ? 0.46 : 1)
      if (h.ground) {
        v.x = damp(v.x, m.x * speed, 14, dt)
        v.z = damp(v.z, m.z * speed, 14, dt)
      } else {
        const along = v.dot(m)
        if (along < speed) v.addScaledVector(m, Math.min(speed - along, dt * 29))
        v.x *= Math.exp(-dt * 0.125)
        v.z *= Math.exp(-dt * 0.125)
      }
    }
    const dive = !h.ground && down('ControlLeft')
    if (dive || h.slam) h.mode = 'dive'
    v.y = Math.max(h.slam ? -106 : dive ? -89 : -61, v.y - dt * (dive ? 63 : 28))
  }
  if (h.attack <= 0 && !h.lock && Math.abs(v.x) + Math.abs(v.z) > 0.5) {
    h.face = turn(h.face, heading(v), 14, dt)
  }
  if (!h.glide) h.bank = 0
  collide(dt, m)
  if (!h.ground && h.jumpHold) {
    // Don't lose a running jump if the player crosses a ledge during the tap window.
    if (!climb && h.jumpHold.key === 'Space' && h.jumpCharge === 0 && coyote > 0) jump()
    h.jumpHold = undefined
  }
  if (h.glide && Math.hypot(v.x, v.z) < 0.1) h.glide = false
  h.spread = clamp(h.spread + (h.glide ? dt / 0.34 : -dt / 0.26), 0, 1)
  if (!h.glide && h.mode === 'glide') h.mode = ''
  if (h.ground && p.y >= 0 && v.length() > 2 && (step -= dt) < 0) {
    step = sprint ? 0.235 : 0.35
    tone(168, 55, 0.13, 0.105)
    tone(910, 260, 0.11, 0.08, 0, true)
  }
}
// Capture the last displayed pose so an interrupted transition can reverse smoothly.
const joints = [
  actor.hip,
  actor.chest,
  actor.head,
  ...actor.limbs.flatMap(({ arm, fore, leg, shin, foot }) => [arm, fore, leg, shin, foot]),
].map((joint) => ({ joint, start: joint.quaternion.clone() }))
let previousMode = '',
  blendTime = 0,
  duration = 0,
  startHeight = 0
const aerial = (mode: string) => mode === 'glide' || mode === 'swing' || mode === 'pull'
export function pose(dt: number) {
  const h = hero
  actor.root.position.copy(p)
  actor.root.rotation.y = -h.face
  const mode = h.glide ? 'glide' : h.guard > 0 ? 'guard' : h.land > 0 && h.roll ? 'roll' : h.mode
  if (mode !== previousMode) {
    if (aerial(mode) || aerial(previousMode) || previousMode === 'charge') {
      duration = blendTime =
        mode === 'glide'
          ? 0.34
          : mode === 'pull'
            ? 0.18
            : previousMode === 'charge'
              ? 0.12
              : h.ground
                ? 0.14
                : 0.26
      startHeight = actor.hip.position.y
      for (const { joint, start } of joints) start.copy(joint.quaternion)
    }
    previousMode = mode
  }
  // Clear rotations left on axes the procedural pose does not normally animate.
  if (blendTime > 0) for (const { joint } of joints) joint.rotation.set(0, 0, 0)
  actor.pose(
    dt,
    clock.value,
    h.mode === 'climb'
      ? down('Space') || direction().lengthSq() || down('ControlLeft')
        ? 6
        : 0
      : Math.hypot(v.x, v.z),
    h.ground ? 0 : v.y || 0.1,
    mode,
    h.attack > 0 ? 1 - h.attack / h.duration : 0,
    mode === 'roll' ? h.land / 0.43 : Math.max(h.land / 0.52, h.jumpCharge),
    h.hurt,
    h.combo,
    h.bank,
    h.spread,
  )
  if (blendTime > 0) {
    blendTime = Math.max(0, blendTime - dt)
    const u = blendTime / duration
    const weight = u * u * (3 - 2 * u)
    actor.hip.position.y += (startHeight - actor.hip.position.y) * weight
    for (const { joint, start } of joints) joint.quaternion.slerp(start, weight)
  }
  const floor = cast(eye(), new V(0, -1, 0), p.y + 1.21, local)
  actor.shadow.position.copy(p)
  actor.shadow.position.y = p.y + 1.24 - floor.length
  actor.shadow.scale.set(1.7, 1.32, 1)
  actor.shadow.visible = floor.length < 5 && actor.root.visible
  const wrist = actor.limbs[0].fore.localToWorld(new V(0, -0.24, 0))
  line(wrist, hook?.point, hook?.age)
  target = aim()
}
export function teleport(pos: V, yaw = 0, pitch = -0.178) {
  p.copy(pos)
  v.set(0, 0, 0)
  view.yaw = hero.face = yaw
  view.pitch = pitch
  view.kick = 0
  hero.ground = true
  coyote = 0.12
  wallTime = 0
  hero.land = hero.attack = hero.guard = hero.slide = hero.dash = hero.hurt = hero.slow = 0
  hero.jumpHold = undefined
  hero.spread = hero.bank = 0
  previousMode = ''
  blendTime = 0
  hero.glide = hero.slam = hero.lock = false
  hero.hp = 100
  hero.inv = 1
  hero.cool.fill(0)
  hero.mode = ''
  climb = undefined
  release()
  queued = detach = 0
  airJump = true
  refresh(true)
}
