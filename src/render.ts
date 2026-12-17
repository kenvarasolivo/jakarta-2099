import * as T from 'three'
import { camera, scene, clock, rng } from './math'
export const renderer = new T.WebGLRenderer({ powerPreference: 'high-performance', antialias: false })
document.body.prepend(renderer.domElement)
export const fog = { value: 1 }
const r = rng(131)
const pixels = new Uint8Array(256 * 256 * 4)
for (let i = 0; i < pixels.length; i++) pixels[i] = r() * 256
export const noise = new T.DataTexture(pixels, 256, 256)
noise.wrapS = noise.wrapT = T.RepeatWrapping
noise.magFilter = noise.minFilter = T.LinearFilter
noise.needsUpdate = true
export const daylight = { value: 0 }
export const uniforms = { daylight, t: clock, noiseMap: { value: noise }, fogRange: fog }
const sky = new T.Mesh(
  new T.SphereGeometry(3500, 40, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 uniform float t,daylight; uniform sampler2D noiseMap; varying vec3 v;
 float n(vec2 p){return texture2D(noiseMap,p/256.).x;}
 float cloud(vec2 p){
 float s=0.,a=.53;for(int i=0;i<7;i++){s+=n(p)*a;p=mat2(1.7,-1.23,1.23,1.7)*p;a*=.51;}return s;}
 void main(){
 vec3 d=normalize(v);
 float y=max(.0,d.y);
 vec3 c=mix(vec3(.66,.37,.53),vec3(.21,.32,.61),smoothstep(-.05,.17,y));
 c=mix(c,vec3(.025,.055,.17),1.-exp(-y*3.1));
 vec3 m=normalize(vec3(.526,.248,-1.));
 float l=length(d-m);
 c+=vec3(.5,.8,1.)*(.36*exp(-l*5.)+.49*exp(-l*34.));
 vec2 s=d.xz/(y+.18)*670.;
 c+=pow(n(s),29.)*smoothstep(.06,.4,y)*.86;
 float moon=1.-smoothstep(.041,.042,l);
 c=mix(c,vec3(.88,1.,1.04)*(1.-.24*cloud(d.xy*75.))+.055,moon);
 vec2 p=d.xz/(max(d.y,.001)+.035)*1.24+vec2(.004*t,0.);
 float a=cloud(p);float edge=cloud(p+vec2(.024,.04));
 vec3 cc=mix(vec3(.44,.31,.52),vec3(.045,.067,.2),smoothstep(.01,.32,y));
 cc+=(edge-a)*vec3(.65,.55,.49)+exp(-l*6.)*vec3(.22,.37,.45);
 c=mix(c,cc,smoothstep(.415,.69,a)*smoothstep(.0,.06,y)*.88);
 c=mix(vec3(.32,.38,.58),c,smoothstep(-.05,.034,d.y));
 if(daylight>.5){
   vec3 dawn=mix(vec3(1.,.79,.61),vec3(.31,.67,.95),smoothstep(-.05,.48,y));
   dawn=mix(dawn,vec3(1.,.95,.87),smoothstep(.42,.64,a)*smoothstep(0.,.09,y)*.76);
   c=dawn*.83+vec3(1.,.74,.38)*(.33*exp(-l*5.)+.55*exp(-l*29.)+moon);
 }
 gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
 }`,
  }),
)
sky.frustumCulled = false
sky.renderOrder = 10
scene.add(sky)
scene.add(new T.HemisphereLight(0xb9dbff, 0x956994, 1.65))
function sun(col: number, x: number, y: number, z: number, intensity: number) {
  const l = new T.DirectionalLight(col, intensity)
  l.position.set(x, y, z)
  scene.add(l)
  return l
}
const mainLight = sun(0x87eaff, 4, 3, -4, 3.8)
const fillLight = sun(0xff7183, -4, 1, -1, 2.4)
sun(0xd8eaff, -1, 4, 4, 1.4)
export function setMorning(morning: boolean) {
  daylight.value = Number(morning)
  mainLight.color.set(morning ? 0xffdda1 : 0x87eaff)
  mainLight.intensity = morning ? 5 : 3.8
  fillLight.color.set(morning ? 0xb6ddff : 0xff7183)
}
const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
const blurred = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
const passCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const size = { value: new T.Vector2() },
  bloom = { value: 1 },
  hit = { value: 0 },
  focus = { value: 0 }
function quad(code: string) {
  return new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        img: { value: target.texture },
        glow: { value: blurred.texture },
        size,
        bloom,
        hit,
        focus,
        daylight,
      },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform vec2 size;uniform sampler2D img,glow;uniform float bloom,hit,focus,daylight;void main(){${code}}`,
    }),
  )
}
const light = quad(`
 vec3 c=vec3(0.);
 for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){
 vec3 a=texture2D(img,v+vec2(x,y)*size*1.65).rgb;
 c+=max(a-mix(.31,.77,daylight),0.);}
 gl_FragColor=vec4(c*.04,1.);`)
const grade = quad(`
 vec3 c=texture2D(img,v).rgb;
 if(bloom>.0){vec3 b=vec3(0.);
 for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++)b+=texture2D(glow,v+vec2(x,y)*size*5.).rgb;
 c+=b*.023+texture2D(glow,v).rgb*.42;}
 float f=dot(v-.5,v-.5);
 c=c*(1.09-.68*f)+vec3(.001,.002,.005);
 c=mix(c,vec3(.05,.52,.76)*(.1+dot(c,vec3(.4))),focus*f*1.45);
 c+=vec3(.86,.01,.015)*hit*f;
 c=pow(c,vec3(.4545));
 c+=.014*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5);
 gl_FragColor=vec4(c,1.);`)
export const settings = {
  sensitivity: 1,
  volume: 0.45,
  quality: 2,
  resolution: 1,
  bloom: true,
  shake: true,
  invert: false,
  distance: 1,
}
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('jkt-options') || '{}'))
} catch {}
export function resize() {
  let scale = Math.min(1.4, devicePixelRatio) * settings.resolution
  const w = Math.round(innerWidth * scale),
    h = Math.round(innerHeight * scale)
  renderer.setSize(w, h, false)
  target.setSize(w, h)
  blurred.setSize(Math.ceil(w / 5), Math.ceil(h / 5))
  size.value.set(1 / w, 1 / h)
  bloom.value = +settings.bloom
  fog.value = settings.distance
  camera.aspect = w / h
  camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)
export function render(damage: number, slow: number) {
  sky.position.copy(camera.position)
  hit.value = damage
  focus.value = slow
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  if (settings.bloom) {
    renderer.setRenderTarget(blurred)
    renderer.render(light, passCam)
  }
  renderer.setRenderTarget(null)
  renderer.render(grade, passCam)
}
