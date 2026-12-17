import { shore } from './geography'
import * as T from 'three'
import { canvas, texture, scene, transform, camera } from './math'
import { uniforms, settings } from './render'
function advertising() {
  const c = canvas(2048, 2048)
  const words = [
    'KOPI  SENJA',
    'APOTEK  +',
    'WARUNG  24',
    'RUMAH MAKAN',
    'MINI  KITA',
    'NASI GORENG',
    'BAKMI  88',
    'TOKO  JAYA',
    'NUSANTARA',
    'ARUNA',
    'ASTRAKA',
    'LANGIT',
    'SENTRA',
    'CAKRAWALA',
    'SURYA',
    'NADI',
    'JAKARTA',
    'JAYA',
    'MERDEKA',
    'ANGKASA',
    'BLOK  NEON',
    'PASAR MALAM',
    'HOTEL  BIRU',
    'PELITA',
    'BATAVIA',
    'PEL ABADI',
    'KOTA LAMA',
    'TIRTA',
    '↑  SUDIRMAN',
    '← KOTA LAMA',
    '↑ PELABUHAN',
    'BLOK NEON →',
  ]
  const col = ['#ff8048', '#48ffd8', '#ff3669', '#ffb347', '#1cdfff', '#db487e', '#ff7234', '#889aff']
  words.forEach((s, i) => {
    c.save()
    c.translate((i % 4) * 512, Math.floor(i / 4) * 256)
    const a = i > 27 ? '#10bc86' : col[i % 8]
    c.fillStyle = i > 27 ? '#036452' : '#090f26'
    c.fillRect(0, 0, 512, 256)
    c.strokeStyle = a
    c.lineWidth = 7
    c.strokeRect(9, 9, 494, 238)
    c.shadowColor = a
    c.shadowBlur = 18
    if (i >= 8 && i < 28) {
      const g = c.createLinearGradient(0, 0, 490, 250)
      g.addColorStop(0, a)
      g.addColorStop(1, '#111133')
      c.fillStyle = g
      c.fillRect(14, 14, 484, 226)
      c.fillStyle = '#ffedde'
      c.beginPath()
      c.arc(130, 123, 85, 0, Math.PI * 2)
      c.fill()
      for (let j = 0; j < 12; j++) {
        c.fillStyle = '#131c42'
        c.fillRect(12, 120 + j * 10, 230, 2 + j * 0.48)
      }
      c.fillStyle = '#121833'
      for (let j = 0; j < 5; j++) {
        c.beginPath()
        c.moveTo(190 + j * 45, 242)
        c.lineTo(352 + j * 27, 28)
        c.lineTo(222 + j * 45, 242)
        c.fill()
      }
      c.fillRect(15, 100, 480, 72)
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 72px Arial'
    c.fillStyle = i < 8 ? a : '#e6fcff'
    c.fillText(s, 256, 139, 446)
    c.font = 'bold 20px Arial'
    c.fillStyle = '#ddefff'
    if (i < 8) c.fillText('•    B U K A    2 4    J A M    •', 256, 198)
    if (i >= 8 && i < 28) c.fillText('J K T     /     2 0 9 9', 390, 203)
    c.restore()
  })
  return texture(c)
}
const mat = new T.ShaderMaterial({
  uniforms: { ...uniforms, ads: { value: advertising() } },
  vertexShader: `
 attribute vec2 data;varying vec3 p,N,C,S;varying vec2 U,K;
 void main(){
 vec4 world=instanceMatrix*vec4(position,1.);
 K=data;U=uv;p=world.xyz;C=instanceColor;N=normalize(mat3(instanceMatrix)*normal);
 S=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 gl_Position=projectionMatrix*viewMatrix*world;
 }`,
  fragmentShader: `
 varying vec3 p,N,C,S; varying vec2 U,K;
 uniform sampler2D noiseMap,ads;uniform float t,fogRange,daylight;
 float hash(vec2 a){return texture2D(noiseMap,(floor(a)+.5)/256.).r;}
 float band(float a,float w){return 1.-smoothstep(w,w+.025,abs(a));}
 void main(){
 float k=floor(K.x+.5),id=floor(K.y+.5);
 vec3 v=cameraPosition-p;
 float dist=length(v);v=normalize(v);
 float lit=.76+.24*N.y+.1*N.z-.19*N.x;
 vec3 c=C*lit;
 if(k==1.){
 if(abs(N.y)<.5){
 float width=abs(N.x)>.5?S.z:S.x;
 vec2 grid=vec2(max(2.,floor(.001+width/(1.32+mod(id,4.)*.34))),max(2.,floor(.001+S.y/3.45)));
 vec2 coord=U*grid,cell=fract(coord);
 vec2 seed=vec2(id*47.,id*91.)+floor(coord);
 float f=hash(seed),floorLight=hash(vec2(id,seed.y)),cluster=hash(floor(seed/vec2(4.,2.)));
 float glass=smoothstep(.04,.09,cell.x)*(1.-smoothstep(.92,.97,cell.x))*smoothstep(.1,.14,cell.y)*(1.-smoothstep(.68+mod(id,3.)*.09,.75+mod(id,3.)*.09,cell.y));
 float bright=smoothstep(.555,.705,.49*f+.31*floorLight+.2*cluster);
 float strip=mod(floor(coord.x),6.+mod(id,6.));
 float frame=step(.5,strip)+step(.61,cell.x);
 if(mod(id,5.)<2.)glass*=min(1.,frame);
 float spec=pow(1.-abs(dot(v,N)),3.);
 vec3 sky=vec3(.09,.19,.31)*(.15+.65*U.y+spec)*(.4+cluster);
 c*=.64+.31*U.y;
 vec3 windows=mix(vec3(.44,.8,1.08),vec3(1.19,.69,.32),step(.58,hash(vec2(seed.y,id))+mod(id,3.)*.06));
 windows=mix(windows,vec3(.87,.86,1.),.45*step(.74,cluster));
 vec3 inside=(.5*c+sky)*(.48+.62*f)+bright*windows*(1.-daylight*.84)*(.25+.67*cluster+.28*step(.58,cell.y));
 if(daylight>.5){
   // Fade individual panes into the facade as they shrink below one pixel.
   float farGlass=smoothstep(260.,960.,dist);
   inside=mix(inside,.48*c+sky*.63+vec3(.035,.045,.07),farGlass);
   glass=mix(glass,.58,farGlass);
 }
 c=mix(c,inside,glass);
 c+=vec3(.06,.091,.14)*band(cell.y-.06,.018);
 if(mod(id,4.)==2.)c+=vec3(.1,.13,.17)*band(cell.x-.055,.036);
 if(mod(id,6.)==1.)c+=vec3(.05,.46,.66)*band(cell.y-.04,.022)*step(.89,floorLight);
 c*=.6+.4*smoothstep(0.,38.,p.y);
 if(p.y<3.25){
 float door=fract(U.x*width/3.3);
 vec3 tint=mix(vec3(.24,.44,.67),vec3(.94,.49,.21),step(.48,hash(vec2(id,3.))));
 c=tint*(.2+.22*f+.36*step(.85,fract(p.y*1.6))+.29*step(2.6,p.y));
 c=mix(c,vec3(.046,.082,.14),max(step(door,.057),step(p.y,.24)));
 }
 }else{
 vec2 q=U*S.xz; float seam=min(fract(q.x*.48),fract(q.y*.48));
 float n=texture2D(noiseMap,p.xz*.19).x;
 c=C*(.94+.14*n-.46*band(seam,.009)) + vec3(.05,.13,.2)*pow(1.-abs(v.y),3.)*(.25+n);
 c+=.07*band(seam-.024,.003);
 float rim=min(min(U.x,1.-U.x)*S.x,min(U.y,1.-U.y)*S.z);
 c+=vec3(.012,.14,.19)*exp(-1.5*rim)*(.55+.6*n);
 }
 }else if(k==2.||k==5.){
 c=C*(k==5.?(.5+1.6*pow(max(0.,sin(t*3.+id)),6.)):1.47);
 }else if(k==3.){
 vec2 a=(vec2(mod(id,4.),7.-floor(id/4.))+clamp(U,.007,.993))/vec2(4.,8.);
 c=texture2D(ads,a).rgb*(1.16+.1*sin(U.y*310.+t*4.)+.24*band(fract(U.y-t*.14)-.5,.04));
 }else if(k==4.||k==6.){
 vec2 g=abs(mod(p.xz+50.,100.)-50.);
 float road=min(g.x,g.y),along=g.x<g.y?p.z:p.x;
 float u=g.x<g.y?p.x:p.z;
 float noise=texture2D(noiseMap,p.xz*.048).x;
 float ripple=.5+(texture2D(noiseMap,p.xz*.31).g-.5)*.49;
 vec2 refl=reflect(-v,N).xz*(4.+noise)+p.xz;
 float spec=pow(1.-abs(v.y),2.);
 float stripe=texture2D(noiseMap,vec2(u*.012,along*.001)+ripple*.004).r;
 float pool=exp(-.32*length(vec2(road-7.8,mod(along+12.5,25.)-12.5)));
 vec3 warm=vec3(1.,.48,.19),blue=vec3(.055,.4,.68);
 c=vec3(.065,.094,.16)*(.96+.15*ripple);
 c+=(warm*pool+mix(blue,warm,step(.52,stripe))*pow(stripe,4.)*(.11+spec)*(.4+ripple));
 c+=blue*spec*noise*.58;
 if(k==6.){c=vec3(.025,.16,.28)+(.14+spec)*mix(blue,warm,step(.66,stripe))*(.2+.67*ripple)*texture2D(noiseMap,refl*vec2(.02,.12)+.01*t).x;}
 else if(road<8.5){
 float lines=band(road-.17,.057)+band(road-7.45,.086)+band(road-3.85,.064)*step(4.,mod(along,8.));
 if(max(g.x,g.y)>9.)c+=mix(vec3(.54,.65,.71),warm,step(road,.5))*lines;
 if(max(g.x,g.y)>9.&&max(g.x,g.y)<12.)c+=vec3(.52)*step(.5,fract(road*.82));
 }else c=vec3(.145,.19,.255)*(.75+.27*noise-.35*step(.96,fract(p.x))-.35*step(.96,fract(p.z)))+warm*pool;
 }else if(k==9.){
 vec2 uv=p.xz*vec2(.002,.012);
 float swell=texture2D(noiseMap,uv+vec2(.008,-.017)*t).r;
 float chop=texture2D(noiseMap,uv*2.7+vec2(-.01,.023)*t).r;
 float wave=swell*.65+chop*.35;
 c=mix(vec3(.018,.19,.32),vec3(.09,.49,.59),wave);
 c+=vec3(.38,.67,.78)*smoothstep(.72,.93,wave);
 c+=vec3(.22,.24,.35)*pow(1.-abs(v.y),4.);
 c+=vec3(.41,.78,.85)*smoothstep(-2.,0.,p.z+${-shore}.+1.2*sin(t*1.7+wave*4.));
 }else if(k==7.){
 vec2 q=U-.5;c=C*.45;
 float r=length(q);c+=vec3(.84,.72,.39)*(band(r-.44,.01)+step(abs(q.y),.24)*(band(abs(q.x)-.123,.023)+band(q.y,.024)*step(abs(q.x),.12)));
 }else if(k==8.){
 c=C*(.4+.68*step(.26,fract(U.y*11.)));
 }
 float haze=1.-exp(-dist*(.00143+.00088*exp(-max(0.,p.y)/100.))/fogRange);
 vec3 air=mix(vec3(.075,.184,.347),vec3(.4,.465,.68),smoothstep(220.,1580.,dist));
 air+=vec3(.125,.01,.094)*smoothstep(350.,1100.,dist)*max(.0,1.-p.y/400.);
 if(daylight>.5){
   vec3 dawnDir=normalize(vec3(.526,.248,-1.));
   float sun=max(0.,dot(N,dawnDir));
   float glare=pow(max(0.,dot(-v,dawnDir)),5.);
   // Keep the middle distance cool and reserve the peach haze for the horizon.
   haze=1.-exp(-dist*(.00094+.00048*exp(-max(0.,p.y)/95.))/fogRange);
   air=mix(vec3(.315,.39,.56),vec3(.72,.52,.49),smoothstep(450.,2000.,dist));
   air+=vec3(.23,.115,.045)*glare;
   if(k==2.||k==5.||k==3.)c*=.85;
   else {
     float exposure=smoothstep(6.,145.,p.y);
     float direct=sun*(.18+.82*exposure);
     c=c*vec3(.94,1.,1.06)+vec3(.045,.054,.077);
     c+=direct*(vec3(.39,.181,.062)+c*vec3(.85,.46,.21));
     if(k==1. && abs(N.y)<.5){
       c+=vec3(.18,.105,.05)*smoothstep(.85,1.,U.y)*exposure*(.3+sun);
       float reflection=pow(max(0.,dot(reflect(-v,N),dawnDir)),18.);
       c+=vec3(.83,.41,.13)*reflection*exposure;
     }
   }
 }
 c=mix(c,air,haze*.987);
 gl_FragColor=vec4(pow(max(c,vec3(.0)),vec3(2.2)),1.);
 }`,
})
// One draw per visible spatial batch and primitive. Material modes share a shader.
const shapes = [new T.BoxGeometry(), new T.CylinderGeometry(0.5, 0.5, 1, 10), new T.ConeGeometry(0.54, 1, 6)]
type Batch = { geometry: number; range: number; points: number[]; colors: number[]; data: number[] }
const batches = new Map<string, Batch>(),
  lods: { mesh: T.InstancedMesh; range: number }[] = []
export function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  k = 0,
  id = 0,
  ry = 0,
  rz = 0,
  rx = 0,
  shape = 0,
  range = 0,
) {
  const key = [shape, range, range ? Math.floor(x / 300) : 0, range ? Math.floor(z / 300) : 0].join()
  let b = batches.get(key)
  if (!b) {
    b = { geometry: shape, range, points: [], colors: [], data: [] }
    batches.set(key, b)
  }
  b.points.push(...transform(x, y, z, w, h, d, ry, rz, rx).elements)
  b.colors.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255)
  b.data.push(k, id)
}
export function finish() {
  for (const b of batches.values()) {
    const g = shapes[b.geometry].clone(),
      m = new T.InstancedMesh(g, mat, b.data.length / 2)
    m.instanceMatrix.array.set(b.points)
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(b.colors), 3)
    g.setAttribute('data', new T.InstancedBufferAttribute(new Float32Array(b.data), 2))
    m.computeBoundingSphere()
    scene.add(m)
    if (b.range) lods.push({ mesh: m, range: b.range })
  }
  batches.clear()
}
export function cull() {
  for (const { mesh, range } of lods) {
    const s = mesh.boundingSphere!
    mesh.visible =
      camera.position.distanceTo(s.center) <
      range * (0.4 + 0.3 * settings.quality) * settings.distance + s.radius
  }
}
