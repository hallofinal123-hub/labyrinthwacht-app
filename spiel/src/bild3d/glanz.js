// Nachbearbeitung: weiches Leuchten für alles, was heller als die Schwelle ist, dazu sanfte Lichter und Randabdunklung.
import * as T from '../../lib/three.min.js';

const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const flach = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false });
const DECKEL = 0.35;
/** Staucht Überhelles schon vor der Kantenglättung. Sonst überstrahlt ein greller Bildpunkt an der Kante alle dunklen und es bleiben Treppen. */
T.ShaderChunk.opaque_fragment += `\n{ float hoch = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); if (hoch > 1.) gl_FragColor.rgb *= (1. + ${DECKEL}*(1. - exp((1. - hoch)/${DECKEL})))/hoch; }`;

export class Glanz {
  constructor(r) {
    this.r = r; this.kamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.szene = new T.Scene(); this.blatt = new T.Mesh(new T.PlaneGeometry(2, 2)); this.blatt.frustumCulled = false; this.szene.add(this.blatt);
    const art = { type: T.HalfFloatType, depthBuffer: false }; this.bild = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }); this.klein = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(1, 1, art));
    // Ein einzelner Bildpunkt ohne gültige Farbe wüchse beim Weichzeichnen zu einer weißen Fläche, auf Radeon-Karten unter Linux so gesehen. Er leuchtet deshalb nicht mit.
    // Vier Abgriffe decken alle 4 x 4 Bildpunkte ab, sonst flackert das Leuchten kleiner Lichter beim Schwenken.
    this.hell = flach(`varying vec2 v; uniform sampler2D t; uniform float s; uniform vec2 d;
      vec3 zurueck(vec3 c){ float m = max(c.r, max(c.g, c.b)); if (m <= 1.) return c; return c/m*min(4., 1. - ${DECKEL}*log(max(1e-4, 1. - (m - 1.)/${DECKEL}))); }
      vec3 teil(vec2 o){ vec3 c = texture2D(t, v + d*o).rgb; if (!(dot(c, c) < 1e6)) return vec3(0.); c = zurueck(c); float m = max(c.r, max(c.g, c.b)); return c*smoothstep(s, s + .7, m); }
      void main(){ gl_FragColor = vec4((teil(vec2(-1.)) + teil(vec2(1.)) + teil(vec2(-1., 1.)) + teil(vec2(1., -1.)))*.25, 1.); }`, { t: { value: null }, s: { value: 1 }, d: { value: new T.Vector2() } });
    this.weich = flach('varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb*.227; c += (texture2D(t, v + d*1.385).rgb + texture2D(t, v - d*1.385).rgb)*.316; c += (texture2D(t, v + d*3.231).rgb + texture2D(t, v - d*3.231).rgb)*.0703; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, d: { value: new T.Vector2() } });
    this.ende = flach(`varying vec2 v; uniform sampler2D t, a, b; uniform float an; uniform vec2 f; void main(){
      vec3 c = f.x > 0. ? (texture2D(t, v + f).rgb + texture2D(t, v - f).rgb + texture2D(t, v + vec2(f.x, -f.y)).rgb + texture2D(t, v + vec2(-f.x, f.y)).rgb)*.25 : texture2D(t, v).rgb; if (an > 0.) c += texture2D(a, v).rgb*.55 + texture2D(b, v).rgb*.6;
      c = min(c, vec3(.7)) + .3*(1. - exp(-max(c - .7, 0.)/.3));
      float l = dot(c, vec3(.21, .72, .07)); c = mix(vec3(l), c, 1.1); c = mix(c, c*c*(3. - 2.*c), .1);
      vec2 q = v - .5; c *= 1. - dot(q, q)*.32; gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`, { t: { value: this.bild.texture }, a: { value: this.klein[0].texture }, b: { value: this.klein[2].texture }, an: { value: 1 }, f: { value: new T.Vector2() } });
  }

  /** Kann das Gerät in dieses Ziel zeichnen? Wenn nicht, wird ohne Nachbearbeitung gemalt. */
  get geht() { if (this.gut === undefined) { const gl = this.r.getContext(); this.r.setRenderTarget(this.bild); this.gut = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; this.r.setRenderTarget(null); } return this.gut; }
  /** fein: Vielfaches der Bildschirmauflösung, in dem gemalt wird. dichte: Bildpunkte je CSS-Punkt. Der Lichtschein richtet sich nach der CSS-Größe und ist so auf jedem Bildschirm gleich breit. */
  passeAn(b, h, dichte = 1, fein = 1) { b = Math.round(b * fein); h = Math.round(h * fein); dichte *= fein; this.bild.setSize(b, h); this.ende.uniforms.f.value.set(fein > 1 ? 0.25 / b * fein : 0, fein > 1 ? 0.25 / h * fein : 0); [4, 4, 10, 10].forEach((q, i) => this.klein[i].setSize(Math.max(1, Math.round(b / dichte / q)), Math.max(1, Math.round(h / dichte / q)))); this.hell.uniforms.d.value.set(dichte / b, dichte / h); }
  zug(stoff, ziel) { this.blatt.material = stoff; this.r.setRenderTarget(ziel); this.r.render(this.szene, this.kamera); }

  /** Ohne `leuchten` bleiben Farben und Ränder gleich, nur der Lichtschein fehlt. So springt beim Stufenwechsel keine Farbe. */
  male(szene, kamera, schwelle, leuchten = true) {
    this.r.setRenderTarget(this.bild); this.r.render(szene, kamera); this.aufrufe = this.r.info.render.calls; this.ende.uniforms.an.value = leuchten ? 1 : 0;
    if (leuchten) {
      const [a, b, c, d] = this.klein, w = this.weich.uniforms, verwische = (von, nach, x, y) => { w.t.value = von.texture; w.d.value.set(x / nach.width, y / nach.height); this.zug(this.weich, nach); };
      this.hell.uniforms.t.value = this.bild.texture; this.hell.uniforms.s.value = schwelle; this.zug(this.hell, a);
      verwische(a, b, 1, 0); verwische(b, a, 0, 1); verwische(a, d, 1, 0); verwische(d, c, 0, 1); verwische(c, d, 1.6, 0); verwische(d, c, 0, 1.6);
    }
    this.zug(this.ende, null);
  }
}
