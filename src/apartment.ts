import { garageScene } from './interceptor'
import * as T from 'three'
import { Actor, outfits, plate, oval, mesh, part } from './actor'
import { canvas, clamp, rng, turn, V } from './math'
import { axis } from './input'
import { actor } from './player'
import { daylight, setMorning, renderer, settings } from './render'

let equipped = outfits.findIndex((o) => o.name === localStorage.getItem('jkt-suit'))
if (equipped < 0) equipped = 0
actor.wear(equipped)

function skyline(morning: boolean) {
  const c = canvas(1536, 640),
    random = rng(18)
  const sky = c.createLinearGradient(0, 0, 0, 640)
  sky.addColorStop(0, morning ? '#398ed0' : '#101545')
  sky.addColorStop(0.63, morning ? '#ffcd9c' : '#b74783')
  sky.addColorStop(1, '#ffb066')
  c.fillStyle = sky
  c.fillRect(0, 0, 1536, 640)
  c.fillStyle = morning ? '#fffbd9' : '#ffcb95'
  c.beginPath()
  c.arc(640, 245, 80, 0, Math.PI * 2)
  c.fill()
  for (let layer = 0; layer < 3; layer++)
    for (let x = 0; x < 1536;) {
      const w = 30 + random() * 84,
        y = 90 + layer * 102 + random() * 260
      c.fillStyle = (morning ? ['#cb9d98', '#8f8295', '#556781'] : ['#573260', '#252250', '#101732'])[layer]
      c.fillRect(x, y, w, 640)
      c.fillStyle = random() < 0.5 ? (morning ? '#ffe9b6' : '#ff5097') : morning ? '#aed9fc' : '#4ecffb'
      c.fillRect(x, y, w, 3)
      for (let j = x + 6; j < x + w - 5; j += 9)
        for (let k = y + 12; k < 640; k += 13) if (random() < 0.36) c.fillRect(j, k, 4, 6)
      x += w + random() * 12
    }
  const tex = new T.CanvasTexture(c.canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function furnish(room: T.Scene) {
  const wood = 0x613339,
    steel = 0x192237,
    glow = -0x4afaff
  plate(room, steel, 0, -0.12, 0, 22, 0.22, 10)
  for (let i = -21; i <= 21; i++) plate(room, 0x353047, i * 0.5, -0.01, 0, 0.49, 0.02, 10)
  plate(room, 0x632841, 0, 0.01, 0, 4, 0.02, 3)
  for (const s of [-1, 1]) plate(room, 0xe68860, 0, 0.024, s * 1.35, 4, 0.01, 0.03)
  const skies = [skyline(false), skyline(true)]
  const windowPane = new T.Mesh(new T.PlaneGeometry(20, 6), new T.MeshBasicMaterial({ map: skies[0] }))
  windowPane.position.set(0, 3, -3.6)
  room.add(windowPane)
  for (let i = -5; i <= 5; i++) plate(room, steel, 2 * i, 3, -3.5, 0.1, 6, 0.12)
  plate(room, steel, 0, 0.32, -3.4, 20, 0.64, 0.26)
  plate(room, -0xff895d, 0, 0.65, -3.3, 20, 0.04, 0.05)
  // Bed and reading lamp
  plate(room, wood, -3.6, 0.68, -3, 3.3, 1.36, 0.24)
  plate(room, steel, -3.6, 0.23, -1.47, 3, 0.46, 2.85)
  plate(room, 0xb4aac4, -3.6, 0.53, -1.47, 2.94, 0.26, 2.8)
  plate(room, 0x703058, -3.6, 0.67, -1, 3, 0.18, 1.92)
  for (const x of [-4.3, -2.95]) oval(room, 0xffd0b4, x, 0.76, -2.4, 0.62, 0.18, 0.36)
  plate(room, wood, -1.52, 0.38, -2.55, 0.83, 0.76, 0.82)
  plate(room, steel, -1.52, 1, -2.55, 0.05, 0.6, 0.05)
  oval(room, -0xff9141, -1.52, 1.35, -2.55, 0.27, 0.25, 0.27)
  const lamp = new T.PointLight(0xff7844, 5, 4)
  lamp.position.set(-1.52, 1.42, -2.25)
  room.add(lamp)
  // Open wardrobe
  plate(room, wood, 3.45, 1.62, -2.87, 3.5, 3.24, 0.86)
  plate(room, steel, 3.45, 1.62, -2.41, 3.25, 2.97, 0.1)
  for (const x of [1.87, 5.03]) plate(room, glow, x, 1.64, -2.33, 0.034, 2.86, 0.04)
  for (const y of [0.23, 2.97]) plate(room, glow, 3.45, y, -2.33, 3.18, 0.03, 0.04)
  plate(room, 0xacb9ca, 3.45, 2.58, -2.14, 3.2, 0.045, 0.045)
  outfits.forEach(({ colors }, i) => {
    const x = 1.95 + ((i + 0.5) * 3) / outfits.length
    const hanger = part(room, x, 0, 0)
    hanger.scale.x = 4 / outfits.length
    plate(hanger, 0xc0caca, 0, 2.44, -2.14, 0.026, 0.29, 0.03)
    plate(hanger, colors[1], 0, 1.76, -2.14, 0.42, 1.12, 0.28)
    for (const s of [-1, 1]) plate(hanger, colors[1], s * 0.21, 2.04, -2.14, 0.16, 0.51, 0.29, s * 0.32)
    plate(hanger, colors[3], 0, 2.16, -1.99, 0.28, 0.04, 0.02)
  })
  room.add(new T.HemisphereLight(0xfffaff, 0x8899ff, 1.65))
  const key = new T.DirectionalLight(0xffe6d9, 2.1)
  key.position.set(3, 5, 4)
  room.add(key)
  const rim = new T.DirectionalLight(0x59dfff, 3)
  rim.position.set(-3, 2, -3)
  room.add(rim)
  return () => {
    windowPane.material.map = skies[daylight.value]
    lamp.intensity = daylight.value ? 0 : 5
    rim.color.set(daylight.value ? 0xffbe76 : 0x59dfff)
    key.intensity = daylight.value ? 3.5 : 2.1
  }
}

function coffeeBar(room: T.Scene) {
  const bar = part(room, 0, 0, -2.66)
  plate(bar, 0x402633, 0, 0.49, 0, 1.94, 0.98, 1.14)
  for (const x of [-0.47, 0.47]) {
    plate(bar, 0x844635, x, 0.51, 0.58, 0.91, 0.85, 0.04)
    plate(bar, 0xe29d64, x, 0.82, 0.62, 0.44, 0.03, 0.04)
  }
  plate(bar, 0xfbd1aa, 0, 1, 0, 2.06, 0.08, 1.22)
  plate(bar, -0xffaa44, 0, 0.94, 0.61, 1.93, 0.02, 0.03)
  const machine = part(bar, 0, 1.04, 0.12)
  plate(machine, 0x17253b, 0, 0.43, -0.21, 0.82, 0.86, 0.29)
  plate(machine, 0xbd5032, 0, 0.76, 0, 0.86, 0.33, 0.72)
  plate(machine, 0x0d1523, 0, 0.75, 0.37, 0.73, 0.19, 0.035)
  for (const x of [-0.24, -0.12, 0.24]) oval(machine, -0x69ffdf, x, 0.75, 0.395, 0.034, 0.034, 0.01)
  plate(machine, 0xd5b18d, 0, 0.55, 0.18, 0.19, 0.13, 0.16)
  plate(machine, 0x263244, 0, 0.04, 0.05, 0.82, 0.08, 0.82)
  for (const x of [0.59, 0.81]) {
    mesh(bar, new T.CylinderGeometry(0.1, 0.1, 0.3), 0x823829, x, 1.2, 0.15)
    mesh(bar, new T.CylinderGeometry(0.11, 0.11, 0.04), 0xfbb759, x, 1.36, 0.15)
  }
  mesh(bar, new T.CylinderGeometry(0.15, 0.11, 0.26), 0x467c79, -0.67, 1.17, 0.13)
  for (let i = -2; i <= 2; i++)
    oval(bar, 0x289561, -0.67 + i * 0.066, 1.44, 0.13, 0.06, 0.24, 0.065).rotation.z = -i * 0.42
  const stream = plate(machine, 0x79320e, 0, 0.37, 0.18, 0.026, 0.26, 0.026)
  const cup = part(machine, 0, 0.19, 0.18)
  mesh(cup, new T.CylinderGeometry(0.121, 0.095, 0.22, 24), 0xfff0cc, 0, 0, 0)
  mesh(cup, new T.TorusGeometry(0.065, 0.018, 8, 18), 0xfff0cc, 0.124, 0, 0)
  const liquid = mesh(cup, new T.CylinderGeometry(0.105, 0.105, 0.006, 24), 0x6a2a12, 0, 0.112, 0)
  const steam = Array.from({ length: 6 }, () => {
    const puff = oval(cup, 0xffffff, 0, 0, 0, 0.025, 0.048, 0.025)
    puff.material = new T.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false })
    return puff
  })
  return (brewing: boolean, full: boolean, t: number, sip: number) => {
    cup.position.set(-0.37 * sip, 0.19 + 0.39 * sip, 0.18 + 0.78 * sip)
    cup.rotation.x = 0.58 * sip
    stream.visible = brewing
    liquid.visible = full
    steam.forEach((p, i) => {
      const f = (t * 1.35 + i / steam.length) % 1
      p.visible = full
      p.position.set(0.045 * Math.sin(f * 7 + t), 0.15 + 0.35 * f, 0.02)
      p.scale.setScalar(0.038 * (1 - f))
    })
  }
}

const stereo = { name: 'Music', x: 3.58, z: 1.75, height: 1.43, width: 1.05 }
function musicPlayer(room: T.Scene) {
  const deck = part(room, stereo.x, 0, stereo.z)
  plate(deck, 0x552939, 0, 0.26, 0, 2.1, 0.5, 0.68)
  plate(deck, 0xae654b, 0, 0.52, 0, 2.14, 0.06, 0.72)
  plate(deck, 0x12182b, 0, 0.81, 0, 1.94, 0.52, 0.56)
  plate(deck, 0x060c18, 0, 0.85, 0.29, 0.82, 0.26, 0.025)
  for (const x of [-0.7, 0.7]) {
    plate(deck, 0x26263b, x, 0.85, 0, 0.54, 0.67, 0.59)
    mesh(deck, new T.TorusGeometry(0.181, 0.016, 8, 32), -0xff9a47, x, 0.8, 0.307)
    oval(deck, 0x080c19, x, 0.8, 0.31, 0.162, 0.162, 0.042)
    oval(deck, 0x536588, x, 0.8, 0.35, 0.08, 0.08, 0.03)
    oval(deck, 0x111421, x, 1.08, 0.3, 0.054, 0.054, 0.02)
  }
  const bars = Array.from({ length: 13 }, (_, i) =>
    plate(deck, -0x28ecec, (i - 6) * 0.055, 0.775, 0.311, 0.036, 0.018, 0.012),
  )
  for (let i = -2; i <= 2; i++)
    plate(deck, i ? 0x8394ae : -0xff9340, i * 0.135, 0.65, 0.29, 0.092, 0.04, 0.04)
  const song = new Audio()
  song.preload = 'none'
  song.src = import.meta.env.BASE_URL + 'skyward.mp3'
  song.loop = true
  song.id = 'skyward'
  document.body.append(song)
  let failed = false
  let wasPlaying = false
  return {
    toggle() {
      if (!song.paused) return song.pause()
      failed = false
      song.volume = settings.volume
      void song.play().catch((error) => {
        if (error.name !== 'AbortError') failed = true
      })
    },
    pause() {
      wasPlaying = !song.paused
      song.pause()
    },
    resume() {
      if (wasPlaying) this.toggle()
    },
    stop() {
      wasPlaying = false
      song.pause()
      song.currentTime = 0
    },
    prompt() {
      if (failed) return 'RETRY MUSIC'
      return song.paused ? 'PLAY SKYWARD' : 'PAUSE SKYWARD'
    },
    update() {
      const beat = (song.currentTime * 44100) / 24000
      bars.forEach((bar, i) => {
        const h = song.paused
          ? 0.018
          : 0.04 + 0.14 * Math.abs(Math.sin(beat * Math.PI + i * 0.71)) * Math.exp(-(beat % 1))
        bar.scale.y = h
        bar.position.y = 0.755 + h / 2
      })
      return !song.paused
    },
  }
}

const stations = [
  stereo,
  { name: 'Bed', x: -3.45, z: 0, height: 2.38, width: 1.55 },
  { name: 'Coffee', x: 0, z: -1.98, height: 2.24, width: 0.95 },
  { name: 'Wardrobe', x: 3.43, z: -1.94, height: 3.5, width: 1.7 },
]
function nearbyStation(pos: V) {
  let nearest: (typeof stations)[number] | undefined
  let range = 1.38
  for (const s of stations) {
    const dist = Math.hypot(
      Math.max(0, Math.abs(s.x - pos.x) - s.width),
      s === stereo ? Math.abs(pos.z - s.z) : Math.max(0, pos.z - s.z),
    )
    if (dist < range) {
      nearest = s
      range = dist
    }
  }
  return nearest
}

export function createApartment(panel: HTMLElement, exit: () => void, deploy: () => void) {
  const room = new T.Scene(),
    cam = new T.PerspectiveCamera(42),
    model = new Actor()
  room.background = new T.Color(0x0b1023)
  room.add(model.root, model.shadow)
  model.shadow.scale.set(1.7, 1.3, 1)
  const lightRoom = furnish(room)
  const coffee = coffeeBar(room)
  const player = musicPlayer(room)
  let firstVisit = true
  const pos = model.root.position
  let bay: T.Scene | undefined
  let garage = false,
    angle = 0
  function visitGarage() {
    if (action || dressing || garage) return
    bay ??= garageScene()
    garage = true
    angle = 0.76
    panel.innerHTML =
      '<div class="residence"><small>PRIVATE GARAGE &nbsp; / &nbsp; B1</small><h2>Nightjar</h2><strong>TWIN AUTOCANNONS &nbsp; / &nbsp; HOLD LMB</strong></div><div class="roomActions"><span>A / D &nbsp; ORBIT</span><button id="deploy">DRIVE OUT [ E ]</button><button id="returnHome">HOME [ B ]</button></div>'
    panel.querySelector('#deploy')!.addEventListener('click', drive)
    panel.querySelector('#returnHome')!.addEventListener('click', walk)
  }
  function drive() {
    close()
    deploy()
  }
  let dressing = false,
    t = 0,
    full = false
  let action: 'sleep' | 'brew' | 'drink' | null = null
  let elapsed = 0
  let interact: HTMLButtonElement, shade: HTMLElement
  let labels: HTMLElement[]
  function walk() {
    garage = false
    dressing = false
    panel.innerHTML = `<div class="residence"><small>SUDIRMAN CENTRAL &nbsp; / &nbsp; 18A</small><h2>Home</h2><strong id="hour"></strong></div>
    ${stations.map((s) => `<span class="station">${s.name}</span>`).join('')}
    <div class="roomActions"><span>WASD &nbsp; MOVE</span><button id="interact"></button><button id="garageExit">GARAGE [ G ]</button><button id="roofExit">ROOFTOP [ B ]</button></div><div id="sleepFade"></div>`
    labels = Array.from(panel.querySelectorAll('.station'))
    interact = panel.querySelector('#interact')!
    shade = panel.querySelector('#sleepFade')!
    interact.onclick = use
    panel.querySelector('#roofExit')!.addEventListener('click', leave)
    panel.querySelector('#garageExit')!.addEventListener('click', visitGarage)
    updateHour()
  }
  function updateHour() {
    lightRoom()
    panel.querySelector('#hour')!.textContent = daylight.value ? '07:00  /  MORNING' : '22:00  /  NIGHT'
  }
  function close() {
    player.stop()
    action = null
    panel.classList.remove('indoor')
  }
  function leave() {
    if (action) return
    if (dressing || garage) walk()
    else {
      close()
      exit()
    }
  }
  function use() {
    if (action || dressing) return
    const station = nearbyStation(pos)
    if (!station) return
    if (station === stereo) return player.toggle()
    if (station.name === 'Wardrobe') return open()
    elapsed = 0
    if (station.name === 'Bed') {
      action = 'sleep'
      shade.textContent = daylight.value ? '22:00  /  NIGHT' : '07:00  /  MORNING'
      pos.set(-3.45, 0.84, -0.76)
    } else {
      action = full ? 'drink' : 'brew'
      pos.set(-0.58, 0, -1.34)
    }
    model.root.rotation.y = 0
  }
  function activity(dt: number) {
    const before = elapsed
    elapsed += dt
    if (action === 'sleep') {
      shade.style.opacity = String(clamp(Math.min(elapsed - 0.42, 2.4 - elapsed) * 2, 0, 1))
      if (before < 1.2 && elapsed >= 1.2) {
        pos.set(-3.45, 0, 0.68)
        setMorning(!daylight.value)
        updateHour()
        model.root.rotation.y = Math.PI
      }
      if (elapsed >= 2.4) action = null
    } else if (action === 'brew' && elapsed >= 2.6) {
      full = true
      action = null
    } else if (action === 'drink' && elapsed >= 1.65) {
      full = false
      action = null
    }
  }
  function prompts() {
    const near = nearbyStation(pos)
    labels.forEach((label, i) => {
      const s = stations[i]
      const q = new V(s.x, s.height, s.z).project(cam)
      label.style.left = (q.x + 1) * 50 + '%'
      label.style.top = (1 - q.y) * 50 + '%'
      label.classList.toggle('near', near === s)
      label.hidden = !!action
    })
    interact.disabled = !!action || !near
    const text =
      action === 'brew'
        ? 'BREWING...'
        : action === 'drink'
          ? 'ENJOYING COFFEE'
          : action === 'sleep'
            ? 'SLEEPING...'
            : !near
              ? 'WALK UP TO USE'
              : near === stereo
                ? player.prompt()
                : near.name === 'Bed'
                  ? daylight.value
                    ? 'REST UNTIL NIGHT'
                    : 'SLEEP UNTIL MORNING'
                  : near.name === 'Coffee'
                    ? full
                      ? 'DRINK COFFEE'
                      : 'MAKE COFFEE'
                    : 'WARDROBE'
    const prompt = text + (interact.disabled ? '' : ' [ E ]')
    if (interact.textContent !== prompt) interact.textContent = prompt
  }
  function open() {
    dressing = true
    pos.set(3.43, 0, -0.78)
    model.root.rotation.y = Math.PI - 0.32
    panel.innerHTML = `<aside><small>HOME &nbsp; / &nbsp; 18A</small><h2>Wardrobe</h2>
 ${outfits.map((o, i) => `<button data-index="${i}"><i style="background:#${o.colors[1].toString(16).padStart(6, '0')};border-color:#${(-o.colors[3]).toString(16).padStart(6, '0')}"></i>${o.name}</button>`).join('')}
 <p>A / D &nbsp; Rotate</p><button id="done">BACK [ B ]</button></aside>`
    const buttons = panel.querySelectorAll('button[data-index]')
    buttons.forEach((b, i) => b.addEventListener('click', () => equip(i)))
    panel.querySelector('#done')!.addEventListener('click', walk)
    function equip(i: number) {
      equipped = i
      actor.wear(i)
      model.wear(i)
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
      localStorage.setItem('jkt-suit', outfits[i].name)
    }
    equip(equipped)
  }
  return {
    close,
    pause: () => player.pause(),
    resume: () => player.resume(),
    enter() {
      if (firstVisit) {
        firstVisit = false
        player.toggle()
      }
      panel.classList.add('indoor')
      panel.hidden = false
      pos.set(0, 0, 1.65)
      model.root.rotation.y = Math.PI
      model.wear(equipped)
      walk()
    },
    key(code: string) {
      if (code === 'KeyB') leave()
      if (code === 'KeyG') visitGarage()
      if (code === 'KeyE') garage ? drive() : use()
    },
    draw(dt: number) {
      t += dt
      const playing = player.update()
      if (garage) {
        angle += axis('KeyD', 'KeyA') * dt * 1.8
        cam.clearViewOffset()
        cam.aspect = innerWidth / innerHeight
        cam.near = 0.1
        cam.updateProjectionMatrix()
        const distance = Math.max(8, 10 / cam.aspect)
        cam.position.set(Math.sin(angle) * distance, 2.85, -Math.cos(angle) * distance)
        cam.lookAt(0, 0.76, 0)
        renderer.render(bay!, cam)
        return
      }
      if (!dressing) {
        const title = playing ? 'Playing / Skyward' : stereo.name
        if (labels[0].textContent !== title) labels[0].textContent = title
      }
      cam.aspect = innerWidth / innerHeight
      // Clip foreground furniture between the wardrobe camera and the player.
      cam.near = dressing ? 1.8 : 0.1
      let speed = 0
      const dx = axis('KeyD', 'KeyA'),
        dz = axis('KeyS', 'KeyW')
      if (dressing) {
        model.root.rotation.y += dx * dt * 2.7
        cam.position.set(3.43, 1.13, 2.35)
        cam.lookAt(3.43, 0.95, -0.78)
        cam.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.17, 0, innerWidth, innerHeight)
      } else {
        cam.clearViewOffset()
        if (action) activity(dt)
        if (!action && (dx || dz)) {
          const delta = new V(dx, 0, dz).normalize().multiplyScalar(dt * 3.6)
          // Inflate each furnishing by the character radius, sliding along its front and sides.
          const minZ = (x: number) => (x < -1.76 ? 0.36 : -1.35)
          const x = clamp(pos.x + delta.x, -4.55, 4.55)
          const blocked = (x: number, z: number) =>
            Math.abs(x - stereo.x) < stereo.width + 0.32 && Math.abs(z - stereo.z) < 0.7
          if (pos.z >= minZ(x) && !blocked(x, pos.z)) pos.x = x
          const z = clamp(pos.z + delta.z, minZ(pos.x), 2.92)
          if (!blocked(pos.x, z)) pos.z = z
          model.root.rotation.y = turn(model.root.rotation.y, Math.atan2(-dx, -dz), 16, dt)
          speed = 4
        }
        const focus = action === 'brew' || action === 'drink'
        if (focus) {
          cam.position.set(1.38, 2.25, 1.05)
          cam.lookAt(-0.24, 1.34, -2.14)
        } else {
          const x = pos.x * 0.32
          cam.position.set(x, 4.35, Math.max(8.65, 13 / cam.aspect) + pos.z * 0.46)
          cam.lookAt(x, 1.32, pos.z * 0.46)
        }
        cam.updateMatrixWorld()
        prompts()
      }
      model.pose(dt, t, speed)
      const sip = action === 'drink' ? Math.sin((elapsed * Math.PI) / 1.65) : 0
      if (sip) {
        const { arm, fore } = model.limbs[1]
        arm.rotation.x = 1.34 * sip
        arm.rotation.z = 0
        fore.rotation.x = 0.4 + 1.18 * sip
        model.head.rotation.x = 0.15 * sip
      }
      coffee(action === 'brew', full, t, sip)
      const lying = action === 'sleep' && elapsed < 1.2
      model.root.rotation.x = lying ? -Math.PI / 2 : 0
      if (lying) {
        model.blade.visible = false
        for (const ribbon of model.scarf) ribbon.visible = false
      }
      model.shadow.visible = !lying
      model.shadow.position.copy(pos)
      model.shadow.position.y = 0.032
      renderer.render(room, cam)
    },
  }
}
