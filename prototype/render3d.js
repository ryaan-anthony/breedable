// 3D creatures, sculpted from genes. Each creature is a list of soft shapes (signed distance fields)
// that a shader blends, lights and textures. Falls back to art.js drawings without WebGL2.
(function (root) {
  const G = root.Genetics, Flat = root.Art;
  const MAX = 48;
  // Materials
  const M = { body: 0, second: 1, horn: 2, leaf: 3, crystal: 4, glow: 5, eye: 6, stone: 7, shell: 8, nose: 9, puff: 10, inner: 11, comet: 12 };
  const hex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  const COLOR = { Clay: '#c9603a', Fern: '#4f9a3f', Sky: '#3b8fd0', Honey: '#e8a01f', Plum: '#8148b8', Coral: '#ee5964', Frost: '#c3dfea', Midnight: '#27367c', Sunrise: '#ff7434' };
  const PALE = { Clay: '#f6d5b4', Fern: '#dcebab', Sky: '#d5eefb', Honey: '#fff0c4', Plum: '#e3cdf6', Coral: '#ffdccf', Frost: '#fbffff', Midnight: '#8f9fe6', Sunrise: '#ffe28a' };
  const INK = { Cream: '#fff0d0', Cocoa: '#45241a', Berry: '#a5164f', Mint: '#74e8b4', Gold: '#f6b81c', Glow: '#c8fbff' };
  const PATTERNS = ['Plain', 'Spots', 'Stripes', 'Patches', 'Swirls', 'Petals', 'Stars'], EYES = ['Round', 'Sleepy', 'Sparkle', 'Cat', 'Moon'];
  const IRIS = { Round: '#6b3a1c', Sleepy: '#2f6f9e', Sparkle: '#7b3fe0', Cat: '#b9d51e', Moon: '#26307c' };
  const AURAS = ['None', 'Pollen', 'Bubbles', 'Fireflies', 'Aurora'];

  /* ---------- Sculpting ---------- */
  // One shape: a cone with round ends from a (radius r0) to b (radius r1).
  // flat squashes it along n; pair mirrors it left and right; k is how softly it blends.
  function sculpt(g, t, o) {
    const P = [], see = k => G.shown(g, k)[0], sp = Flat.SPECIES[g.species], rig = sp.rig;
    const add = (a, r0, b, r1, mat = 0, x = {}) => { if (P.length < MAX) P.push({ a, r0, b, r1, mat, k: x.k ?? .06, pair: !!x.pair, n: x.n || [0, 0, 1], flat: x.flat ?? 1, type: x.type || 0 }); };
    const breath = Math.sin(t * 2.2), sway = Math.sin(t * 1.7), flap = Math.sin(t * 3.4), R = {};

    // Every head: skull, cheeks, muzzle, big eyes. m is muzzle length.
    const head = (h, s, m, k) => {
      const [x, y, z] = h, top = y - .32 * s;
      R.h = h; R.s = s;
      add([0, y, z], s, [0, y + .05 * s, z - .1 * s], s * .95, 0, { k, n: [0, 1, 0], flat: .9 });
      add([.47 * s, y - .3 * s, z + .36 * s], .45 * s, [.5 * s, y - .32 * s, z + .2 * s], .4 * s, 0, { pair: 1, k: .1 });
      add([0, top, z + .7 * s], .3 * s, [0, top, z + (.7 + m) * s], .2 * s, 0, { k: .1 });
      R.eye = [.415 * s, y - .02 * s, z + .66 * s]; R.er = .335 * s;
      R.muzzle = [0, y - .42 * s, z + .82 * s, .46 * s]; R.nose = [0, y - .19 * s, z + (.7 + m + .155) * s];
      R.mouth = [y - .4 * s, z + (.7 + m) * s + .06]; R.top = [0, y + s * .9, z - .06 * s];
    };
    if (rig === 'stone') {          // Pebblin: sturdy hopper with river-stone armor
      const y = breath * .008;
      add([0, .43 + y, -.06], .37, [0, .74 + y, .0], .27, 0, { k: .12 });
      add([.29, .3, -.02], .245, [.34, .2, .1], .16, 0, { pair: 1, k: .08 });
      add([.31, .1, .02], .1, [.36, .095, .36], .135, 1, { pair: 1, k: .05 });
      add([.27, .74 + y, .12], .1, [.36, .53 + y, .3], .085, 0, { pair: 1, k: .06 });
      add([.36, .52 + y, .31], .1, [.35, .5 + y, .35], .09, 1, { pair: 1, k: .03 });
      head([0, 1.17 + y, .1], .47, .1, .07);
      add([.36, .8 + y, .1], .15, [.4, .73 + y, .02], .13, M.stone, { pair: 1, k: .012, n: [.75, .55, .3], flat: .65 });
      add([.4, .5 + y, -.12], .13, [.4, .42 + y, -.17], .11, M.stone, { pair: 1, k: .012, n: [.9, .3, -.1], flat: .6 });
      add([0, .84 + y, -.29], .15, [0, .74 + y, -.35], .15, M.stone, { k: .012 }); add([0, .52 + y, -.42], .14, [0, .44 + y, -.42], .12, M.stone, { k: .012 });
      R.belly = [0, .47 + y, .27, .32]; R.tail = [0, .3, -.42];
    } else if (rig === 'cloud') {   // Cloudrel: a floating wisp with a thunderhead mane
      const y = .2 + Math.sin(t * 1.5) * .05;
      add([0, .56 + y, 0], .27, [0, .28 + y, -.18], .2, 0, { k: .1 });
      add([0, .28 + y, -.18], .2, [0, .2 + y, -.46], .11, 0, { k: .1 });
      add([.18, .46 + y, .16], .1, [.22, .27 + y, .27], .1, 1, { pair: 1, k: .05 });
      add([.17, .24 + y, -.1], .12, [.21, .08 + y, -.02], .1, 1, { pair: 1, k: .06 });
      for (const [x, yy, z, r] of [[.33, .7, .0, .2], [.2, .58, .2, .15], [.42, .86, -.12, .15], [.24, .8, -.26, .22]]) add([x, yy + y, z], r, [x * .8, yy + y, z], r, M.puff, { pair: 1, k: .045 });
      add([0, .54 + y, .26], .15, [0, .54 + y, .26], .15, M.puff, { k: .045 }); add([0, .98 + y, -.36], .22, [0, .66 + y, -.36], .2, M.puff, { k: .05 });
      head([0, 1.1 + y, .12], .45, .06, .05);
      const w = flap * .12;
      if (sp.wing === 'bird') for (let i = 0; i < 4; i++) add([.34, .84 + y - i * .05, -.2], .1, [1.04 - i * .15, 1.2 + y + w - i * .24, -.42], .13 - i * .012, i % 2 ? 1 : 0, { pair: 1, k: .02, n: [.25, .1, 1], flat: .3 });
      else if (sp.wing === 'moth') { add([.34, .86 + y, -.2], .14, [.88, 1.2 + y + w, -.36], .3, 1, { pair: 1, k: .03, n: [.35, 0, 1], flat: .14 }); add([.34, .66 + y, -.22], .12, [.74, .5 + y + w, -.34], .21, 0, { pair: 1, k: .03, n: [.35, 0, 1], flat: .16 }); }
      else { add([.34, .74 + y, -.1], .16, [.84, .86 + y + w, -.26], .1, 1, { pair: 1, k: .04, n: [.2, .5, .8], flat: .3 }); add([.34, .6 + y, -.1], .12, [.68, .58 + y + w, -.24], .08, 0, { pair: 1, k: .04, n: [.2, .5, .8], flat: .3 }); }
      R.belly = [0, .4 + y, .2, .2]; R.tail = [0, .2 + y, -.52]; R.air = 1;
    } else {                        // Fernwick: a light-footed forest runner
      const y = breath * .007;
      add([0, .52 + y, .2], .25, [0, .5 + y, -.3], .235, 0, { k: .1 });
      add([.15, .42, .24], .125, [.17, .13, .29], .088, 0, { pair: 1, k: .07 });
      add([.17, .1, .29], .105, [.17, .09, .39], .1, 1, { pair: 1, k: .03 });
      add([.17, .42, -.3], .18, [.2, .25, -.26], .1, 0, { pair: 1, k: .08 });
      add([.2, .25, -.27], .09, [.2, .11, -.37], .08, 0, { pair: 1, k: .04 });
      add([.2, .095, -.37], .098, [.2, .09, -.27], .092, 1, { pair: 1, k: .03 });
      add([0, .64 + y, .28], .22, [0, .84 + y, .36], .22, 0, { k: .08 });
      head([0, 1.08 + y, .4], .45, .2, .06);
      for (let i = 0; i < 4; i++) { const a = .3 + i * .74, x = Math.sin(a), z = Math.cos(a); add([x * .17, .76 + y, .32 + z * .17], .07, [x * .42, .5 + y, .28 + z * .36], .115 - .012 * i, M.leaf, { pair: 1, k: .01, n: [x, .5, z], flat: .24 }); }
      add([0, .76 + y, .5], .07, [0, .46 + y, .6], .1, M.leaf, { k: .01, n: [0, .4, 1], flat: .24 });
      R.belly = [0, .38 + y, .24, .24]; R.tail = [0, .56 + y, -.48];
    }

    const [hx, hy, hz] = R.h, s = R.s, T = R.top, tw = sway * .02, q = s / .4;
    // Ears
    const ear = (tip, r0, r1, base, n, f) => { add(base, r0, tip, r1, 0, { pair: 1, k: .035, n, flat: f }); const m = (a, b, q) => a.map((v, i) => v + (b[i] - v) * q); const off = n.map(v => v * .035); add(m(base, tip, .22).map((v, i) => v + off[i]), r0 * .62, m(base, tip, .82).map((v, i) => v + off[i] * .7), r1 * .6, M.inner, { pair: 1, k: .012, n, flat: f * .8 }); };
    const E = (x, y, z) => [x * s, hy + y * s, hz + z * s];
    if (sp.ear === 'long') ear(E(.78 + tw, 2.25, -.5), .15, .14, E(.4, .72, -.15), [.3, .1, 1], .3);
    if (sp.ear === 'round') ear(E(.82, .92, -.12), .15, .175, E(.6, .6, -.1), [.25, .05, 1], .42);
    if (sp.ear === 'fin') ear(E(1.95, .72 + tw, -.55), .17, .05, E(.72, .2, -.15), [.25, .5, 1], .26);
    if (sp.ear === 'point') ear(E(.86 + tw, 1.42, -.2), .19, .03, E(.52, .62, -.08), [.25, 0, 1], .34);
    if (sp.ear === 'tall') ear(E(1.0 + tw, 1.85, -.3), .21, .025, E(.52, .6, -.12), [.3, 0, 1], .32);
    if (sp.ear === 'leaf') ear(E(1.75, 1.0 + tw, -.45), .19, .02, E(.66, .38, -.15), [.2, .5, 1], .22);
    if (sp.ear === 'feeler') { add(E(.3, .85, .1), .03, E(.62, 1.55 + tw, .3), .022, 0, { pair: 1, k: .02 }); add(E(.64, 1.6 + tw, .32), .085, E(.7, 1.62 + tw, .34), .08, 1, { pair: 1, k: .02 }); }

    // Crest
    const c = see('crest');
    if (c === 'Tuft') { const y = T[1], z = T[2]; add([0, y - .06, z - .02], .13, [.05 + tw, y + .1, z + .12], .075, 0, { k: .06 }); add([.05 + tw, y + .1, z + .12], .075, [.13 + tw, y + .1, z + .24], .03, M.inner, { k: .06 }); add([-.05, y - .05, z - .1], .11, [-.1 + tw, y + .12, z - .02], .05, 0, { k: .06 }); add([.06, y - .06, z - .14], .1, [.12 + tw, y + .08, z - .12], .045, 0, { k: .06 }); }
    if (c === 'Nubs') add([.12, T[1] - .05, T[2] + .06], .1, [.2, T[1] + .15, T[2] + .1], .035, M.horn, { pair: 1, k: .012 });
    if (c === 'Sprout') { add([0, T[1] - .04, T[2]], .026, [tw, T[1] + .2, T[2]], .018, M.leaf, { k: .02 }); add([.02 + tw, T[1] + .2, T[2]], .025, [.36 + tw, T[1] + .34 + tw, T[2] + .08], .13, M.leaf, { k: .015, n: [-.4, 1, .5], flat: .22 }); add([-.02 + tw, T[1] + .2, T[2]], .025, [-.3 + tw, T[1] + .38 - tw, T[2] + .08], .11, M.leaf, { k: .015, n: [.4, 1, .5], flat: .22 }); }
    if (c === 'Curls') { let p = null; for (let i = 0; i < 6; i++) { const a = 1.75 + i * .82, r = .3 - i * .022, v = [(.74 + .03 * i) * s - Math.cos(a) * r * .85, hy + .42 * s + Math.sin(a) * r, hz - .1 * s + Math.cos(a) * r * .5 + i * .02]; if (p) add(p, .125 - i * .012, v, .115 - i * .012, M.horn, { pair: 1, k: .01 }); p = v; } }
    if (c === 'Antlers') { const b = [.11, T[1] - .05, T[2] - .02], m = [.24, T[1] + .2, T[2] - .08], e = [.27, T[1] + .5, T[2] - .02]; add(b, .06, m, .046, M.horn, { pair: 1, k: .015 }); add(m, .046, e, .016, M.horn, { pair: 1, k: .015 }); add([.17, T[1] + .08, T[2] - .04], .038, [.16, T[1] + .27, T[2] + .13], .012, M.horn, { pair: 1, k: .015 }); add([.25, T[1] + .27, T[2] - .06], .038, [.45, T[1] + .42, T[2] - .06], .012, M.horn, { pair: 1, k: .015 }); }
    if (c === 'Crystal') { add([0, T[1] + .12, T[2]], .3, [0, 1, 0], .095, M.crystal, { type: 1, k: .004 }); add([.13, T[1] + .02, T[2] - .01], .19, [.4, 1, .05], .07, M.crystal, { type: 1, k: .004, pair: 1 }); add([0, T[1] + .02, T[2] + .11], .15, [0, 1, .5], .06, M.crystal, { type: 1, k: .004 }); }
    if (c === 'Comet') { const q = [0, T[1] + .26 + Math.sin(t * 2) * .025, T[2] + .04]; add(q, .1, q, .1, M.glow, { k: .03 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + t * .4; add(q, .06, [q[0] + Math.sin(a) * .19, q[1] + Math.cos(a) * .19, q[2]], .01, M.glow, { k: .03 }); } add([q[0], q[1] + .02, q[2] - .1], .075, [q[0] + .1 + tw, q[1] + .16, q[2] - .6], .008, M.comet, { k: .03 }); }

    // Tail: a chain that sways
    const tail = see('tail'), [tx, ty, tz] = R.tail, chain = (pts, r, mat, x = {}) => { for (let i = 0; i < pts.length - 1; i++) add(pts[i], r[i], pts[i + 1], r[i + 1], mat, { k: .03, ...x }); };
    const W = i => Math.sin(t * 2.4 - i * .7) * .05 * i;
    if (tail === 'Stub') add([tx, ty, tz + .06], .14, [tx + .03 + W(1), ty + .16, tz - .12], .09, 0, { k: .05 });
    if (tail === 'Puff') { add([tx, ty, tz + .08], .07, [tx + .04, ty + .08, tz - .06], .07, 0, { k: .05 }); for (const [x, y, z, r] of [[.08, .14, -.16, .2], [.2, .24, -.12, .15], [-.02, .3, -.2, .16], [.1, .06, -.26, .15]]) add([tx + x + W(1), ty + y, tz + z], r, [tx + x + W(1), ty + y, tz + z], r, M.puff, { k: .05 }); }
    if (tail === 'Frond') { const p = [[tx, ty, tz + .06], [tx + .16 + W(1), ty + .12, tz - .16], [tx + .28 + W(2), ty + .38, tz - .22], [tx + .3 + W(3), ty + .66, tz - .14]]; chain(p, [.05, .034, .026, .016], M.leaf); for (let i = 1; i < 4; i++) for (const d of [-1, 1]) add(p[i], .02, [p[i][0] + d * (.24 - i * .035), p[i][1] + .1, p[i][2] + .03], .085 - i * .012, M.leaf, { k: .012, n: [0, .5, 1], flat: .25 }); }
    if (tail === 'Ribbon') chain([[tx, ty, tz + .06], [tx + .2 + W(1), ty - .02, tz - .18], [tx + .4 + W(2), ty + .2, tz - .22], [tx + .32 + W(3), ty + .48, tz - .22], [tx + .52 + W(4), ty + .72, tz - .2]], [.08, .1, .12, .14, .03], 1, { n: [.3, .2, 1], flat: .3, k: .05 });
    if (tail === 'Lantern') { const p = [[tx, ty, tz + .06], [tx + .24 + W(1), ty + .06, tz - .18], [tx + .42 + W(2), ty + .34, tz - .2], [tx + .4 + W(3), ty + .62, tz - .12]]; chain(p, [.085, .06, .045, .034], 0); add([p[3][0], p[3][1] + .1, p[3][2]], .13, [p[3][0], p[3][1] + .2, p[3][2]], .09, M.glow, { k: .015 }); }

    add(R.eye, R.er, R.eye, R.er, M.eye, { pair: 1, k: .004 });
    add(R.nose, .034, [.018, R.nose[1] + .008, R.nose[2] - .004], .03, M.nose, { k: .008, pair: 1 });
    return { P, R };
  }

  /* ---------- Shader ---------- */
  const FS = `#version 300 es
precision highp float; precision highp int;
out vec4 O;
uniform vec2 uRes; uniform vec4 A[${MAX}],B[${MAX}],N[${MAX}],K[${MAX}]; uniform int uN;
uniform vec3 uCam,uAt,uC1,uC2,uPale,uInk,uIris; uniform vec4 uMuz,uBelly,uEye; uniform vec2 uMouth;
uniform float uT,uFov,uLid,uCrack,uBlend,uSeed; uniform int uPat,uAura,uKind,uEgg,uTwo; uniform float uAir;
int L[${MAX}]; int nL;
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 h3(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba);if(l2<1e-6)return length(p-a)-r1;float rr=r1-r2,a2=l2-rr*rr,il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return (sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float prim(int i,vec3 p){
  vec4 a=A[i],b=B[i],n=N[i],k=K[i]; if(k.w>.5)p.x=abs(p.x);
  if(k.z>.5){ // six-sided crystal
    vec3 u=normalize(b.xyz),v=normalize(cross(u,vec3(.3,.1,1.))),w=cross(u,v),q=p-a.xyz;float y=dot(q,u);vec2 h=abs(vec2(dot(q,v),dot(q,w)));float d=max(h.x*.866+h.y*.5,h.y)-b.w*(1.-.25*y/a.w);float tip=(h.x*.866+h.y*.5)*.86+(y-a.w*.86)*.5;return max(max(d,tip),-y-a.w)*.85;}
  if(n.w<.99){vec3 d=p-a.xyz;float s=dot(d,n.xyz);vec3 ba=b.xyz-a.xyz;ba-=n.xyz*dot(ba,n.xyz);float t=clamp(dot(d,ba)/max(dot(ba,ba),1e-5),0.,1.);float off=s-t*dot(b.xyz-a.xyz,n.xyz);vec3 q=a.xyz+(d-n.xyz*s)+n.xyz*off/n.w;return rc(q,a.xyz,a.xyz+ba,a.w,b.w)*n.w*.92;}
  return rc(p,a.xyz,b.xyz,a.w,b.w);}
float puff(vec3 p){return (ns(p*13.)-.5)*.035;}
float mapL(vec3 p){float d=1e3;for(int j=0;j<nL;j++){int i=L[j];float e=prim(i,p);if(K[i].x>9.5&&K[i].x<10.5)e-=puff(p);d=smin(d,e,K[i].y);}return d;}
float mapF(vec3 p){float d=1e3;for(int i=0;i<uN;i++)d=smin(d,prim(i,p),K[i].y);return d;}
vec3 nor(vec3 p){vec2 e=vec2(1,-1)*.0016;return normalize(e.xyy*mapL(p+e.xyy)+e.yyx*mapL(p+e.yyx)+e.yxy*mapL(p+e.yxy)+e.xxx*mapL(p+e.xxx));}
float shadow(vec3 p,vec3 l){float r=1.,t=.03;for(int i=0;i<18;i++){float d=mapF(p+l*t);r=min(r,9.*d/t+.12);t+=clamp(d,.03,.14);if(r<.01||t>1.8)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<5;i++){float h=.045*float(i);o+=(h-mapF(p+n*h))*s;s*=.72;}return clamp(1.-1.9*o,0.,1.);}
// Nearest pattern cell, flattened onto the skin. xy is the offset, z the distance off the skin, w a random number.
vec4 cell(vec3 p,vec3 n,float s){vec3 q=p*s,i=floor(q);float m=9.;vec3 o=vec3(9);float id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=i+vec3(x,y,z);vec3 r=c+.2+.6*h3(c+uSeed)-q;float d=dot(r,r);if(d<m){m=d;o=r;id=h1(c+3.);}}float off=dot(o,n);vec3 t=o-n*off,u=normalize(cross(n,vec3(.2,1.,.1))),v=cross(n,u);return vec4(dot(t,u),dot(t,v),off,id);}
float pattern(vec3 p,vec3 n){
  p.x=abs(p.x);
  if(uPat==1){vec4 c=cell(p,n,5.);return smoothstep(.05,-.03,length(c.xy)-.3-.1*c.w+abs(c.z)*.2);}
  if(uPat==2){float w=ns(p*4.)*1.4,s=sin(p.y*17.+p.z*7.+w*3.);float back=smoothstep(.75,-.2,n.z*.8-n.y*.6);return smoothstep(.45,.62,s)*back;}
  if(uPat==3){return smoothstep(.54,.58,ns(p*2.7+uSeed+4.));}
  if(uPat==4){vec4 c=cell(p,n,3.3);float r=length(c.xy),a=atan(c.y,c.x);float s=abs(fract(a/6.2832+r*4.4+c.w)-.5)*2.;return smoothstep(.5,.62,s)*smoothstep(.46,.4,r)*step(abs(c.z),.5);}
  if(uPat==5){vec4 c=cell(p,n,4.2);float r=length(c.xy),a=atan(c.y,c.x)+c.w*6.;return smoothstep(.03,-.02,r-.17-.17*abs(cos(a*2.5)));}
  if(uPat==6){vec4 c=cell(p,n,4.6);float r=length(c.xy),a=atan(c.y,c.x)+c.w*6.;float k=abs(fract(a/1.2566)-.5)*2.;return smoothstep(.025,-.02,r-mix(.11,.33,pow(k,2.2))*(.6+.6*c.w));}
  return 0.;}
vec3 sky(vec3 d){return mix(vec3(.34,.42,.3),mix(vec3(.72,.84,.95),vec3(.34,.56,.9),clamp(d.y,0.,1.)),smoothstep(-.25,.2,d.y));}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(l+v);float a=r*r,nh=max(dot(n,h),0.),d=nh*nh*(a*a-1.)+1.;return a*a/(3.14159*d*d)*max(dot(n,l),0.)*.25/max(.12,dot(n,v)*.7+.3);}
vec4 shade(vec3 p,vec3 rd,vec3 ro){
  vec3 n=nor(p),v=-rd,sun=normalize(vec3(-.52,.78,.62));
  float best=1e3,sw=0.;int id=0;vec3 col=vec3(0);float glow=0.,rough=.62,fur=1.,sss=.35;float bodyW=0.;
  for(int j=0;j<nL;j++){int i=L[j];float d=prim(i,p);if(d<best){best=d;id=i;}}
  int mat=int(K[id].x+.5);
  float wb=0.,ws=0.;
  for(int j=0;j<nL;j++){int i=L[j];int m=int(K[i].x+.5);if(m>1)continue;float w=exp(-(prim(i,p)-best)*55.);if(m==0)wb+=w;else ws+=w;}
  vec3 q=vec3(abs(p.x),p.yz);
  if(mat<=1){
    float two=ws/max(wb+ws,1e-4);
    float bel=smoothstep(1.12,.82,length((p-uBelly.xyz)*vec3(1.,.82,.9))/uBelly.w);
    float muz=smoothstep(1.1,.86,length((p-uMuz.xyz)*vec3(.82,1.,.9))/uMuz.w);
    float mark=max(two,max(bel,muz));
    float face=smoothstep(uEye.w*1.35,uEye.w*2.,length(q-uEye.xyz));
    float pt=pattern(p,n)*face*(1.-muz)*(1.-.85*bel)*(1.-.75*two);
    vec3 base=uC1*mix(.72,1.12,smoothstep(-.7,.8,n.y))*(.9+.2*ns(p*5.));
    vec3 sec=mix(uPale,uC2,uTwo==1?.92:0.); if(uTwo==0&&two>.5&&max(bel,muz)<.5)sec=mix(uC1*.45,uPale,.12);
    col=mix(base,sec,mark);col=mix(col,uInk,pt);if(uPat==6)glow=pt*.35;
    // Fur: fine strands combed down and back.
    vec3 s=vec3(p.x*95.,p.y*20.+p.z*8.,p.z*95.);float f=ns(s)*.6+ns(s*2.1)*.4;col*=.8+.4*f;n=normalize(n+(vec3(ns(s+7.),ns(s+19.),ns(s+31.))-.5)*.34);
    // Mouth
    float mx=abs(p.x),my=uMouth.x-.018*sin(clamp(mx/.075,0.,1.)*3.14159)+(mx>.075?(mx-.075)*.5:0.);float mw=smoothstep(.009,.004,abs(p.y-my))*step(mx,.105)*step(uMouth.y-.09,p.z);mw=max(mw,smoothstep(.007,.003,mx)*step(my,p.y)*step(p.y,uMouth.x+.09)*step(uMouth.y-.06,p.z)*.8);col=mix(col,vec3(.07,.02,.025),mw*float(uEgg==0));
    // A dark rim seats the eye in the skull.
    col*=mix(.12,1.,smoothstep(uEye.w*.98,uEye.w*(q.y>uEye.y?1.16:1.05),length(q-uEye.xyz)));
  } else if(mat==2){float r=sin((p.y*1.3+p.x*.9+p.z)*95.)*.5+.5;col=mix(vec3(.42,.27,.15),vec3(.88,.76,.55),smoothstep(-.1,.35,(p.y-A[id].y)*2.+.12))*(.78+.22*r);rough=.38;fur=0.;n=normalize(n+vec3(0,(r-.5)*.25,0));}
  else if(mat==3){float vein=smoothstep(.45,.5,abs(fract((p.x+p.y*1.3+p.z)*17.)-.5));col=mix(vec3(.07,.27,.06),vec3(.25,.55,.12),ns(p*9.)*.7+.3*max(n.y,0.));col*=1.-.25*vein;rough=.4;fur=0.;sss=.8;}
  else if(mat==4){float f=pow(1.-max(dot(n,v),0.),2.);col=mix(vec3(.1,.5,.72),vec3(.7,.97,1.),f*.8+.35*ns(p*11.));glow=.25+.3*f;rough=.09;fur=0.;}
  else if(mat==5){float f=max(dot(n,v),0.);return vec4(mix(vec3(1.5,.55,.08),vec3(2.1,1.75,.9),f*f),1.);}
  else if(mat==12){float f=clamp((A[id].z-p.z)*1.8,0.,1.);return vec4(mix(vec3(1.7,1.1,.4),vec3(1.2,.25,.7),f),1.);}
  else if(mat==6){
    vec3 c=A[id].xyz;float sx=sign(p.x);c.x*=sx;vec3 e=(p-c)/A[id].w,look=normalize(vec3(sx*.2,-.02,1.)+vec3(uCam.x,0,0)*.055);
    vec3 rx=normalize(cross(vec3(0,1,0),look)),ry=cross(look,rx);vec2 u=vec2(dot(e,rx),dot(e,ry));float r=length(u),fr=step(0.,dot(e,look));
    float ang=atan(u.y,u.x),fib=ns(vec3(cos(ang)*9.,sin(ang)*9.,r*3.));
    col=vec3(.93,.92,.9);float ir=smoothstep(.86,.82,r)*fr;vec3 ic=uIris*(.45+1.3*fib)*mix(.7,1.9,smoothstep(.3,-.6,u.y));ic*=mix(1.,.2,smoothstep(.66,.85,r));col=mix(col,ic,ir);
    float pu=uKind==3?length(u*vec2(3.2,.9))-.6:r-.5;
    if(uKind==4){pu=max(r-.56,-(length(u-vec2(.22,.12))-.45));col=mix(col,vec3(1.,.82,.36)*1.1,smoothstep(.02,-.02,pu)*fr);}
    else col=mix(col,(uKind==2?vec3(.05,.015,.13):vec3(.008,.006,.01)),smoothstep(.03,-.03,pu)*fr);
    if(uKind==2){float a=ang+.3,k=abs(fract(a/1.2566)-.5)*2.;col=mix(col,vec3(1.,.78,.5),smoothstep(.03,-.02,length(u-vec2(.03,-.04))-mix(.09,.3,k*k))*fr);}
    float lid=u.y-(uKind==1?.24:.84)+u.x*u.x*.25-0.+uLid*2.;
    if(lid>0.){col=uC1*.62*(.8+.3*ns(p*60.));rough=.6;fur=.6;}
    else{float hi=smoothstep(.2,.13,length(u-vec2(-.27,.33)))+.55*smoothstep(.1,.05,length(u-vec2(.26,-.28)));col*=mix(.45,1.,smoothstep(0.,-.35,lid));
      vec3 rf=reflect(rd,normalize(p-c));float fz=pow(1.-max(dot(normalize(p-c),v),0.),4.);return vec4(col*(.62+.5*max(dot(n,sun),0.))+sky(rf)*(.04+.35*fz)+hi*1.15,1.);}
  }
  else if(mat==7){float s=ns(p*9.)*.6+ns(p*28.)*.4;col=mix(vec3(.22,.25,.27),vec3(.56,.58,.56),s);col=mix(col,vec3(.2,.36,.14),smoothstep(.35,.9,n.y)*smoothstep(.45,.6,ns(p*7.+2.))*.8);rough=.45;fur=0.;n=normalize(n+(vec3(ns(p*30.),ns(p*30.+5.),ns(p*30.+9.))-.5)*.3);}
  else if(mat==8){
    float y=p.y,b=smoothstep(.02,-.01,abs(y-.62-.07*sin(atan(p.x,p.z)*5.))-.13);vec4 c=cell(p,n,3.4);float sp=smoothstep(.03,-.02,length(c.xy)-.12-.14*c.w);
    vec3 s=mix(uPale,uC2,uTwo==1?.95:.0);col=mix(uC1,s,max(b,sp));col*=.94+.12*ns(p*45.);col*=1.-.16*smoothstep(.62,.8,ns(p*24.));rough=.3;fur=0.;sss=.3;
    if(uCrack>0.){float az=atan(p.x,p.z);float zig=abs(fract(az*2.4+.1)-.5)*2.;float l=abs(p.y-.84-.2*(zig-.5)-.03*sin(az*23.));l=min(l,max(abs(fract(az*1.2+.3)-.5-.12*sin(p.y*22.))*.55,step(p.y,.84)*0.+abs(p.y-.84)-.12-.1*uCrack));l*=.75;float band=smoothstep(.75*uCrack+.35,.75*uCrack+.2,abs(az-.5));float k=smoothstep(.016,.007,l)*band;col=mix(col,vec3(.03,.015,.02),k);col+=smoothstep(.07,.02,l)*band*vec3(1.,.72,.25)*.28*uCrack*(1.-k);}
  }
  else if(mat==9){col=vec3(.07,.025,.03);rough=.16;fur=0.;}
  else if(mat==10){float s=ns(p*20.)*.6+ns(p*50.)*.4;vec3 b=mix(uPale,uC2,uTwo==1?.55:.0);col=mix(b*.72,mix(b,vec3(1),.45),.35*s+.65*smoothstep(-.6,.7,n.y));n=normalize(n+(vec3(ns(p*34.),ns(p*34.+5.),ns(p*34.+9.))-.5)*.55);sss=.9;}
  else if(mat==11){vec3 b=uTwo==1?uC2:mix(uPale,uC1,.25);float s=ns(vec3(p.x*80.,p.y*14.,p.z*80.));col=b*(.78+.36*s);sss=.8;}
  float nl=dot(n,sun),sh=shadow(p+n*.012,sun),oc=ao(p,n),wrap=clamp((nl+sss*.45)/(1.+sss*.45),0.,1.);
  vec3 lit=vec3(3.,2.7,2.25)*wrap*mix(sh,1.,sss*.14);
  lit+=mix(vec3(.24,.32,.17),vec3(.52,.68,.95),n.y*.5+.5)*oc*1.05;
  lit+=vec3(.3,.22,.14)*max(dot(n,normalize(vec3(.8,.1,.5))),0.)*oc;
  vec3 c=col*lit*mix(vec3(.55),vec3(1),oc);
  c+=col*vec3(1.,.42,.25)*pow(clamp(dot(rd,sun)*.5+.5,0.,1.),3.)*sss*.35*sh;
  float fr=pow(1.-max(dot(n,v),0.),3.);
  c+=fur*fr*(col*.8+.12)*(.55+.9*max(n.y,0.))*oc*1.5;                         // soft light catching the fur edge
  c+=ggx(n,v,sun,rough)*sh*vec3(3.,2.8,2.4)*mix(.7,.22,fur);
  c+=sky(reflect(rd,n))*(.03+.5*fr)*(1.-rough)*(1.-fur)*oc*1.2;
  c+=col*glow*2.;
  return vec4(c,1.);}
vec3 tone(vec3 x){x*=.72;return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
void over(inout vec4 o,vec3 c,float a){o=vec4(mix(o.rgb*step(.0001,o.a),c,a/(max(a+o.a*(1.-a),1e-4))),a+o.a*(1.-a));}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  vec3 f=normalize(uAt-uCam),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f),rd=normalize(f+uFov*(uv.x*r+uv.y*u)),ro=uCam;
  vec4 o=vec4(0);
  if(uAura==4){float d=length(uv*vec2(1.2,1.12)+vec2(0,.3)),w=ns(vec3(uv*2.6,uT*.4))*.22;for(int i=0;i<3;i++){float k=.84+float(i)*.12+w*.5;float a=exp(-pow((d-k)/.05,2.))*smoothstep(-.75,.1,uv.y)*.75;vec3 c=i==0?vec3(.35,1.,.72):i==1?vec3(.4,.72,1.):vec3(.82,.5,1.);over(o,c,a*(.65+.35*ns(vec3(uv.x*22.,uv.y*2.,uT))));}}
  // Soft contact shadow on the ground.
  if(rd.y<0.){float t=-ro.y/rd.y;vec3 g=ro+rd*t;if(length(g.xz)<2.){float d=mapF(g+vec3(0,uAir>.5?.32:.03,0));float a=uAir>.5?.34*smoothstep(.5,-.1,d-.2):.62*pow(clamp(1.-d/.42,0.,1.),2.);vec3 l=normalize(vec3(-.52,.78,.62));float c=1.;for(int i=1;i<15;i++){float h=float(i)*.13;c=min(c,mapF(g+l*h)/(.06+.22*h)+.15);}a=max(a,.36*(1.-smoothstep(0.,1.,c)));a*=smoothstep(1.45,.45,length(g.xz))*smoothstep(1.,.7,abs(uv.x))*smoothstep(1.,.86,abs(uv.y));over(o,vec3(.015,.07,.06),a);}}
  nL=0;for(int i=0;i<uN;i++){bool hit=false;for(int s=0;s<2;s++){vec3 a=A[i].xyz,b=B[i].xyz;float rad=max(A[i].w,B[i].w);if(K[i].z>.5){b=a;rad=A[i].w*1.2;}if(s==1){if(K[i].w<.5)break;a.x=-a.x;b.x=-b.x;}vec3 c=(a+b)*.5-ro;float R=length(b-a)*.5+rad+K[i].y+.03;float t=dot(c,rd);if(dot(c,c)-t*t<R*R){hit=true;break;}}if(hit){L[nL]=i;nL++;}}
  if(nL>0){
    float t=length(uAt-ro)-1.6,px=uFov*2./uRes.y,md=1e3,mt=t;bool hit=false;
    for(int i=0;i<120;i++){vec3 p=ro+rd*t;float d=mapL(p);if(d<px*t*.35){hit=true;break;}if(d/t<md){md=d/t;mt=t;}t+=d*.86;if(t>length(uAt-ro)+2.2)break;}
    if(hit){vec4 c=shade(ro+rd*t,rd,ro);o=vec4(tone(c.rgb),1.);}
    else if(md<px*1.1){vec4 c=shade(ro+rd*mt,rd,ro);over(o,tone(c.rgb),1.-md/(px*1.1));}
  }
  if(uAura>0&&uAura<4)for(int i=0;i<9;i++){float s=float(i);vec2 c=vec2(sin(s*2.4+.6)*(.72+.12*sin(s*5.)),-.62+s*.17+.05*sin(uT*1.3+s*2.));float d=length(uv-c);
    if(uAura==2){float R=.045+.05*fract(s*.37);float q=d/R;if(q<1.){vec3 n=vec3((uv-c)/R,sqrt(1.-q*q));float e=pow(q,5.);over(o,mix(vec3(.7,.92,1.),vec3(1.,.75,.95),n.y*.5+.5),.12+.6*e*smoothstep(1.,.96,q));over(o,vec3(1),smoothstep(.2,.1,length(n.xy-vec2(-.4,.45))));}}
    else{float R=uAura==1?.02:.016,g=uAura==1?.05:.1*(.6+.4*sin(uT*3.+s*4.));vec3 k=uAura==1?vec3(1.,.86,.35):vec3(.82,1.,.4);over(o,k,.7*exp(-d*d/(g*g)*2.5));over(o,mix(k,vec3(1),.6),smoothstep(R,R*.5,d));}}
  O=vec4(o.rgb*o.a,o.a);
}`;

  let gl, cv, U = {}, prog, last;
  function init(again) {
    if (!again) cv = document.createElement('canvas');
    gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return false;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}')); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.SCISSOR_TEST); return true;
  }
  const u = n => U[n] ??= gl.getUniformLocation(prog, n);
  const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

  // o: { t seconds, yaw radians, blink 0..1, egg cracks 0..3 }
  function render(g, W, H, o = {}) {
    if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
    const y0 = cv.height - H; gl.viewport(0, 0, W, H); gl.scissor(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const t = o.t || 0, cols = G.shown(g, 'color'), egg = o.egg !== undefined;
    let S = egg ? { P: [{ a: [0, .56, 0], r0: .53, b: [0, 1.06, 0], r1: .33, mat: M.shell, k: .01, n: [0, 0, 1], flat: 1 }], R: { muzzle: [0, 0, 0, .1], belly: [0, 0, 0, .1], eye: [9, 9, 9], er: .1, mouth: [9, 9] } } : sculpt(g, t, o);
    const { P, R } = S, a = new Float32Array(MAX * 4), b = new Float32Array(MAX * 4), n = new Float32Array(MAX * 4), k = new Float32Array(MAX * 4);
    P.forEach((p, i) => { a.set([...p.a, p.r0], i * 4); b.set([...p.b, p.r1], i * 4); n.set([...norm(p.n), p.flat], i * 4); k.set([p.mat, p.k, p.type || 0, p.pair ? 1 : 0], i * 4); });
    gl.uniform4fv(u('A[0]'), a); gl.uniform4fv(u('B[0]'), b); gl.uniform4fv(u('N[0]'), n); gl.uniform4fv(u('K[0]'), k); gl.uniform1i(u('uN'), P.length);
    const size = egg ? 1 : ({ Little: .8, Medium: .9, Large: 1 })[G.shown(g, 'size')[0]] * (R.air ? 1.1 : 1), yaw = o.yaw ?? .52, D = 6.4, at = egg ? .72 : 1.02;
    const topY = Math.max(...P.map(p => p.type ? p.a[1] + p.r0 : Math.max(p.a[1] + p.r0, p.b[1] + p.r1))), wide = Math.max(...P.map(p => p.type ? 0 : Math.max(Math.abs(p.a[0]) + p.r0, Math.abs(p.b[0]) + p.r1)));
    // Zoom to fit the creature, so tall ears and wide wings stay in the picture.
    const fit = o.fit ?? Math.max(.16, (topY + .12) / (1.8 * D), (wide + .1) / D), fov = (egg ? .125 : fit) / size, cy = egg ? .72 : 1.02 / 1;
    const look = egg ? cy : 1.12 * fov * D / 1.28 - .1;      // keeps feet on the same line at every size
    gl.uniform2f(u('uRes'), W, H); gl.uniform1f(u('uFov'), fov); gl.uniform3f(u('uCam'), Math.sin(yaw) * D, look + 1.35, Math.cos(yaw) * D); gl.uniform3f(u('uAt'), 0, look, 0);
    const c3 = (nme, h) => gl.uniform3fv(u(nme), hex(h));
    c3('uC1', COLOR[cols[0]]); c3('uC2', COLOR[cols[1] || cols[0]]); c3('uPale', PALE[cols[0]]); c3('uInk', INK[G.shown(g, 'ink')[0]]); c3('uIris', IRIS[G.shown(g, 'eyes')[0]]);
    gl.uniform1i(u('uTwo'), cols[1] ? 1 : 0); gl.uniform1i(u('uPat'), PATTERNS.indexOf(G.shown(g, 'pattern')[0])); gl.uniform1i(u('uKind'), EYES.indexOf(G.shown(g, 'eyes')[0]));
    gl.uniform1i(u('uAura'), egg ? 0 : AURAS.indexOf(G.shown(g, 'aura')[0])); gl.uniform1i(u('uEgg'), egg ? 1 : 0); gl.uniform1f(u('uCrack'), o.egg || 0); gl.uniform1f(u('uAir'), R.air || 0);
    gl.uniform4fv(u('uMuz'), R.muzzle); gl.uniform4fv(u('uBelly'), R.belly); gl.uniform4f(u('uEye'), ...R.eye, R.er); gl.uniform2fv(u('uMouth'), R.mouth); gl.uniform1f(u('uLid'), o.blink || 0); gl.uniform1f(u('uT'), t); gl.uniform1f(u('uSeed'), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    last = fit; return [0, y0, W, H];
  }

  /* ---------- Putting creatures on the page ---------- */
  let ok = false; try { ok = init(); } catch (e) { console.warn('3D off:', e.message); }
  if (!ok) { root.Art3D = { on: false }; return; }
  const cache = new Map(), genomes = new Map(), queue = []; let busy = false;
  const keyOf = (g, x) => g.species + JSON.stringify(G.KEYS.map(k => k === 'ink' && G.shown(g, 'pattern')[0] === 'Plain' ? '' : G.shown(g, k))) + x;
  const esc = s => s.replace(/"/g, "'");
  const tag = (g, x, cls, size, label) => { const k = esc(keyOf(g, x)); genomes.set(k, { g, x }); return `<canvas class="${cls}" data-art="${k}" width="${size}" height="${size}" role="img" aria-label="${label}"></canvas>`; };
  const PIX = Math.min(2, root.devicePixelRatio || 1);

  function snap(k, size) {
    const id = k + size; let c = cache.get(id);
    if (!c) {
      const { g, x } = genomes.get(k), big = size < 260 ? size * 2 : size, r = render(g, big, big, x.startsWith('egg') ? { egg: +x.slice(3) } : {});
      c = document.createElement('canvas'); c.width = c.height = size; const d = c.getContext('2d'); d.imageSmoothingQuality = 'high'; d.drawImage(cv, ...r, 0, 0, size, size);
      cache.set(id, c); if (cache.size > 260) cache.delete(cache.keys().next().value);
    }
    return c;
  }
  const paint = el => { el.getContext('2d').drawImage(snap(el.dataset.art, el.width), 0, 0); el.dataset.ok = 1; };
  function pump() {
    const end = performance.now() + 14;
    while (ok && queue.length && performance.now() < end) { const el = queue.shift(); if (el.isConnected && !el.dataset.ok) paint(el); }
    if (queue.length) requestAnimationFrame(pump); else busy = false;
  }
  function scan() {
    for (const el of document.querySelectorAll('canvas[data-art]:not([data-ok]):not([data-q])')) {
      if (cache.has(el.dataset.art + el.width)) { paint(el); continue; }
      el.dataset.q = 1; const r = el.getBoundingClientRect(); (r.top < innerHeight ? queue.unshift(el) : queue.push(el));
    }
    if (queue.length && !busy) { busy = true; requestAnimationFrame(pump); }
    if (!liveOn && document.querySelector('.hero canvas,.burst canvas')) { liveOn = true; requestAnimationFrame(live); }
  }

  // The big view is alive: it breathes, blinks, wags, and turns when dragged.
  let liveOn = false, yaw = .52, drag = null, detail = 400, prev = 0, late = 0, fitK = '', fit;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function live(now) {
    const el = document.querySelector('.hero canvas,.burst canvas'); if (!el) { liveOn = false; yaw = .52; prev = 0; return; }
    if (ok && el.dataset.ok && (!calm || drag) && detail >= 200) {
      const t = calm ? 0 : now / 1000, b = t % 4.3, blink = b > 4.12 ? Math.sin((b - 4.12) / .18 * Math.PI) : 0, q = Math.min(detail, el.width), { g } = genomes.get(el.dataset.art);
      if (fitK !== el.dataset.art) { fitK = el.dataset.art; render(g, 8, 8); fit = last; }
      const r = render(g, q, q, { t, yaw, blink, fit }), d = el.getContext('2d'); d.clearRect(0, 0, el.width, el.height); d.imageSmoothingQuality = 'high'; d.drawImage(cv, ...r, 0, 0, el.width, el.height);
      // A slow device gets less detail, then a still picture.
      if (prev) { late = now - prev > 55 ? late + 1 : Math.max(0, late - 1); if (late > 12) { late = 0; detail -= 90; if (detail < 200) { yaw = .52; el.getContext('2d').clearRect(0, 0, el.width, el.height); paint(el); } } }
      prev = now;
    }
    requestAnimationFrame(live);
  }
  document.addEventListener('pointerdown', e => { const el = e.target.closest?.('.hero canvas,.burst canvas'); if (el) { drag = { x: e.clientX, yaw }; el.setPointerCapture(e.pointerId); } });
  document.addEventListener('pointermove', e => { if (drag) yaw = drag.yaw - (e.clientX - drag.x) * .012; });
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { drag = null; });

  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; });
  cv.addEventListener('webglcontextrestored', () => { U = {}; ok = init(true); });
  new MutationObserver(scan).observe(document, { childList: true, subtree: true });
  root.Art = { ...Flat,
    creature: (g, o = {}) => tag(g, '', 'creature', Math.round((o.still ? 150 : 240) * PIX), Flat.label(g)),
    egg: (g, cracks = 0) => tag(g, 'egg' + cracks, 'egg', Math.round(200 * PIX), 'Egg') };
  root.Art3D = { on: true, render, cv, snap: (g, size, o) => { const r = render(g, size, size, o); const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(cv, ...r, 0, 0, size, size); return c; } };
})(self);
