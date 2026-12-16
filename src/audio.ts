import { settings } from './render'
import { clamp } from './math'
let ctx: AudioContext,
  master: GainNode,
  wind: GainNode,
  road: GainNode,
  engine: OscillatorNode,
  motor: GainNode,
  tires: GainNode,
  noise: AudioBuffer
function bus(volume = 0, parent: AudioNode = master) {
  const g = ctx.createGain()
  g.gain.value = volume
  g.connect(parent)
  return g
}
function wash(hz: number) {
  const g = bus(),
    n = ctx.createBufferSource(),
    f = ctx.createBiquadFilter()
  n.buffer = noise
  n.loop = true
  f.frequency.value = hz
  n.connect(f)
  f.connect(g)
  n.start()
  return g
}
export function audio(on: boolean) {
  if (!ctx && !on) return
  if (!ctx) {
    ctx = new AudioContext()
    master = bus(0, ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    let a = noise.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    wind = wash(1100)
    road = wash(280)
    tires = wash(3900)
    motor = bus()
    engine = ctx.createOscillator()
    engine.type = 'triangle'
    engine.connect(motor)
    engine.start()
    for (const hz of [55, 82.48, 110.17, 164.81, 207.6, 246.94]) {
      const o = ctx.createOscillator()
      o.frequency.value = hz
      o.connect(bus(0.014))
      o.start()
    }
  }
  if (on) void ctx.resume()
  master.gain.setTargetAtTime(on ? settings.volume : 0, ctx.currentTime, 0.065)
}
let transit = 6
export function ambience(dt: number, y: number, speed: number, driving: boolean, skid: boolean) {
  if (!ctx) return
  const now = ctx.currentTime
  wind.gain.setTargetAtTime(0.016 + Math.min(0.73, speed * 0.008) + y * 0.00031, now, 0.13)
  road.gain.setTargetAtTime(0.25 / (1 + y * 0.02), now, 0.22)
  motor.gain.setTargetAtTime(driving ? 0.18 : 0, now, 0.05)
  engine.frequency.setTargetAtTime(42 + speed * 3.1, now, 0.08)
  tires.gain.setTargetAtTime(skid ? 0.18 : 0, now, 0.06)
  if ((transit -= dt) < 0) {
    transit = 12 + Math.random() * 17
    tone(181, 109, 2.4, 0.036, 0.65)
  }
}
export function tone(hz: number, end: number, seconds: number, volume = 0.21, pan = 0, hiss = false) {
  if (!ctx) return
  const now = ctx.currentTime,
    s = ctx.createStereoPanner()
  s.pan.value = clamp(pan, -1, 1)
  s.connect(master)
  const g = bus(0.001, s)
  g.gain.linearRampToValueAtTime(volume, now + Math.min(0.017, seconds * 0.1))
  g.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
  if (hiss) {
    const o = ctx.createBufferSource(),
      f = ctx.createBiquadFilter()
    o.buffer = noise
    f.type = 'bandpass'
    f.frequency.value = hz
    f.frequency.exponentialRampToValueAtTime(end, now + seconds)
    o.connect(f)
    f.connect(g)
    o.start()
    o.stop(now + seconds)
  } else {
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.value = hz
    o.frequency.exponentialRampToValueAtTime(end, now + seconds)
    o.connect(g)
    o.start()
    o.stop(now + seconds)
  }
}
export function impact(strength = 1) {
  tone(127, 26, 0.42, 0.53 * strength)
  tone(1800, 90, 0.32, 0.6 * strength, 0, true)
}
