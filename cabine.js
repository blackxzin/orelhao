import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const LARANJA = 0xf24a00, AZUL = 0x0c5f6b, AMARELO = 0xffc93c
const VISOR = { desligado: 'ALÔ?', livre: 'ALÔ?', ouvindo: 'OUVINDO', pensando: 'DISCANDO', falando: 'FALANDO' }

export function montar (tela) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)')
  const r = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: 'low-power' })
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .95
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, .1, 60)
  const pm = new T.PMREMGenerator(r); cena.environment = pm.fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .55; pm.dispose()

  const sol = new T.DirectionalLight(0xfff0d8, 2.6); sol.position.set(4, 6, 5); sol.castShadow = true
  sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); sol.shadow.radius = 6; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03
  const contra = new T.DirectionalLight(0x63e0e6, 2.2); contra.position.set(-5, 2, -4)
  const dentro = new T.PointLight(AMARELO, 5, 5, 1.6); dentro.position.set(0, .75, .75)
  cena.add(sol, contra)

  const tudo = new T.Group(); cena.add(tudo)
  const malha = (g, m, x = 0, y = 0, z = 0, pai = tudo) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o }
  const fibra = new T.MeshPhysicalMaterial({ color: LARANJA, roughness: .42, clearcoat: .7, clearcoatRoughness: .18, envMapIntensity: .7, side: T.DoubleSide })
  const forro = new T.MeshStandardMaterial({ color: AZUL, roughness: .75, side: T.DoubleSide })
  const metal = new T.MeshStandardMaterial({ color: 0xc9d3d6, roughness: .28, metalness: .9 })
  const preto = new T.MeshPhysicalMaterial({ color: 0x12191c, roughness: .35, clearcoat: .6 })

  // Casca: um perfil girado, com a borda grossa e arredondada da fibra de vidro.
  const casca = new T.Group(); casca.position.y = .62; casca.scale.set(1.0, 1.13, .92); casca.rotation.x = .1; tudo.add(casca)
  const R = 1.42, r2 = 1.29, fim = Math.PI * .665, fora = [], lado = []
  for (let i = 0; i <= 60; i++) { const a = fim * i / 60; fora.push(new T.Vector2(Math.max(1e-4, R * Math.sin(a)), -R * Math.cos(a))); lado.push(new T.Vector2(Math.max(1e-4, r2 * Math.sin(a)), -r2 * Math.cos(a))) }
  const pf = fora.at(-1), pd = lado.at(-1), meio = pf.clone().add(pd).multiplyScalar(.5), raio = pf.distanceTo(pd) / 2, ini = Math.atan2(pf.y - meio.y, pf.x - meio.x)
  for (let i = 1; i <= 10; i++) { const a = ini + Math.PI * i / 10; fora.push(new T.Vector2(meio.x + raio * Math.cos(a), meio.y + raio * Math.sin(a))) }
  for (const [p, m] of [[fora, fibra], [lado, forro]]) malha(new T.LatheGeometry(p, 96).rotateX(Math.PI / 2), m, 0, 0, 0, casca)

  // Aparelho
  const fone = new T.Group(); fone.position.set(.12, .52, -.28); tudo.add(fone); fone.add(dentro)
  malha(new RoundedBoxGeometry(1.02, 1.42, .4, 5, .09), new T.MeshPhysicalMaterial({ color: 0xf3f1e6, roughness: .4, clearcoat: .5 }), .12, 0, 0, fone)
  malha(new RoundedBoxGeometry(.8, .3, .06, 4, .03), preto, .12, .44, .2, fone)
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d'), tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace
  const lcd = new T.Mesh(new T.PlaneGeometry(.7, .2), new T.MeshBasicMaterial({ map: tx, toneMapped: false })); lcd.position.set(.12, .44, .235); fone.add(lcd)
  const teclas = []
  for (let l = 0; l < 4; l++) for (let k = 0; k < 3; k++) teclas.push(malha(new RoundedBoxGeometry(.17, .13, .08, 3, .03), new T.MeshStandardMaterial({ color: 0x24343a, roughness: .5, emissive: AMARELO, emissiveIntensity: 0 }), -.1 + k * .22, .16 - l * .175, .21, fone))
  malha(new RoundedBoxGeometry(.5, .05, .06, 3, .02), metal, .12, -.58, .2, fone)

  // Monofone no gancho, à esquerda, com o fio espiral
  const mono = new T.Group(); mono.position.set(-.62, .08, .2); fone.add(mono)
  malha(new T.CapsuleGeometry(.085, .72, 8, 20), preto, 0, 0, .1, mono)
  for (const s of [1, -1]) { const b = malha(new T.CylinderGeometry(.15, .17, .16, 28), preto, 0, s * .42, .02, mono); b.rotation.x = Math.PI / 2 }
  malha(new RoundedBoxGeometry(.3, .16, .2, 4, .04), metal, -.45, .1, .05, fone)
  const guia = new T.CubicBezierCurve3(new T.Vector3(-.62, -.42, .26), new T.Vector3(-.72, -1.15, .5), new T.Vector3(-.1, -1.2, .45), new T.Vector3(-.1, -.7, .12)), fio = []
  for (let i = 0; i <= 520; i++) { const t = i / 520, a = t * Math.PI * 2 * 26, p = guia.getPoint(t), g = guia.getTangent(t), n = new T.Vector3(0, 0, 1).cross(g).normalize(), b = g.clone().cross(n); fio.push(p.addScaledVector(n, Math.cos(a) * .045).addScaledVector(b, Math.sin(a) * .045)) }
  malha(new T.TubeGeometry(new T.CatmullRomCurve3(fio), 1100, .014, 6), preto, 0, 0, 0, fone)

  // Poste e calçada portuguesa
  malha(new T.CylinderGeometry(.1, .1, 1.7, 28), metal, 0, -1.72, -.25)
  malha(new T.CylinderGeometry(.3, .34, .08, 36), metal, 0, -2.45, -.25)
  const p = document.createElement('canvas'); p.width = p.height = 1024; const q = p.getContext('2d')
  q.fillStyle = '#efeadd'; q.fillRect(0, 0, 1024, 1024); q.fillStyle = '#1b2326'
  for (let y = -200; y < 1200; y += 170) { q.beginPath(); for (let i = 0; i <= 1024; i += 8) q.lineTo(i, y + Math.sin(i / 1024 * Math.PI * 6) * 62); for (let i = 1024; i >= 0; i -= 8) q.lineTo(i, y + 85 + Math.sin(i / 1024 * Math.PI * 6 + .55) * 62); q.fill() }
  q.strokeStyle = 'rgba(120,115,100,.35)'; q.lineWidth = 1.5
  for (let i = 0; i < 1024; i += 16) { q.beginPath(); q.moveTo(i, 0); q.lineTo(i, 1024); q.moveTo(0, i); q.lineTo(1024, i); q.stroke() }
  const pedra = new T.CanvasTexture(p); pedra.colorSpace = T.SRGBColorSpace; pedra.anisotropy = 8
  const borda = new T.MeshStandardMaterial({ color: 0xcfc8b6, roughness: .9 })
  malha(new T.CylinderGeometry(2.15, 2.15, .22, 96), [borda, new T.MeshStandardMaterial({ map: pedra, roughness: .8 }), borda], 0, -2.6, 0)

  // Ondas de som que saem da abertura
  const ondas = [0, 1, 2].map(() => { const o = new T.Mesh(new T.TorusGeometry(1, .018, 10, 90), new T.MeshBasicMaterial({ color: AMARELO, transparent: true, opacity: 0, depthWrite: false })); o.position.set(0, .56, .7); tudo.add(o); return o })

  let estado = 'desligado', nivel = 0, suave = 0, mx = 0, my = 0, gx = -.6, gy = 0, sujo = true
  const visor = () => { x.fillStyle = '#0a2a22'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#8dffc4'; x.font = '700 92px "Atkinson Hyperlegible Next Variable",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(VISOR[estado], 256, 86, 480); tx.needsUpdate = true; sujo = true }
  visor(); document.fonts.ready.then(visor)

  // Na conversa a câmera chega perto da cúpula; no convite mostra a peça inteira.
  const perto = () => document.body.classList.contains('conversa')
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = tela.parentElement; if (!w || !h) return
    r.setSize(w, h, false); camera.aspect = w / h
    const [alto, largo, y] = perto() ? [3.9, 3.9, .5] : [5.5, 4.9, -.45]
    const d = Math.max(alto, largo / camera.aspect) / 2 / Math.tan(T.MathUtils.degToRad(27 / 2))
    camera.position.set(0, y + .75, d + .6); camera.lookAt(0, y, 0); camera.updateProjectionMatrix(); sujo = true
  }).observe(tela.parentElement)
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5 }, { passive: true })

  let ultimo = 0
  r.setAnimationLoop(ms => {
    const parado = calmo.matches
    if (parado && !sujo) return
    if (ms - ultimo < (estado === 'livre' || estado === 'desligado' ? 32 : 15)) return
    const t = ms / 1000, dt = Math.min(.1, (ms - ultimo) / 1000); ultimo = ms; sujo = false
    const fala = estado === 'falando', ouve = estado === 'ouvindo', pensa = estado === 'pensando'
    suave += ((ouve ? nivel : fala ? .45 + .3 * Math.sin(t * 9) * Math.sin(t * 3.7) : 0) - suave) * Math.min(1, dt * 14)
    gx += ((perto() ? .5 : -.6) + (parado ? 0 : mx * .35) - gx) * Math.min(1, dt * 4); gy += ((parado ? 0 : my * .12) - gy) * Math.min(1, dt * 4)
    tudo.rotation.set(gy, gx, 0)
    mono.rotation.z = parado ? 0 : fala ? Math.sin(t * 34) * .018 * suave * 2 : 0
    mono.position.z = .2 + (ouve || fala ? .06 : 0)
    dentro.intensity = 5 + suave * 22; dentro.color.set(ouve ? 0x8dffc4 : AMARELO)
    teclas.forEach((k, i) => { k.material.emissiveIntensity = pensa && (parado || Math.floor(t * 7) % 12 === (i * 5) % 12) ? 1.6 : 0 })
    ondas.forEach((o, i) => { const f = parado ? (i + 1) / 4 : (t * .7 + i / 3) % 1; o.scale.set(.8 + f * .5, (.8 + f * .5) * 1.13, 1); o.position.z = .7 + f * .8; o.material.color.set(ouve ? 0x8dffc4 : AMARELO); o.material.opacity = (1 - f) * Math.min(1, suave * 1.7) })
    r.render(cena, camera)
  })
  return { estado: e => { if (e !== estado) { estado = e; visor() } }, nivel: n => { nivel = n } }
}
