"""One hundred invented creatures. No animal body plans: every one is a single plump body built from odd parts.
Ten families, each named for what is strange about it. Parts are dealt from decks so no two share a recipe."""
from wild import *
from wild import SPEC, ORDER, render
import random
FAM = ['Bobbins', 'Earhands', 'Peepers', 'Wobblers', 'Loafers', 'Drifters', 'Topknots', 'Grinners', 'Oddlets', 'Bigtails']
#        main       second     pale       accent
PAL = [('#ff7eb6', '#7a5cff', '#fff0f7', '#ffe14d'), ('#35d0ba', '#ff6f61', '#eafff8', '#ffd166'), ('#8f6bff', '#2ee6c5', '#f3edff', '#ff9ad5'), ('#ffb52e', '#e8437a', '#fff6da', '#4cc9f0'), ('#4aa8ff', '#ffd23f', '#eef8ff', '#ff6b8b'), ('#b6e84a', '#6a4cf0', '#fbffe0', '#ff8f5a'), ('#ff6a4d', '#3fd2c7', '#ffeadf', '#ffe066'), ('#d59bff', '#4f7cff', '#fbf2ff', '#ffc24b'), ('#2f4fb8', '#ff8fc7', '#dfe8ff', '#8dffcf'), ('#ffd9ec', '#ff5f9e', '#ffffff', '#6fd6ff'), ('#19b37d', '#ffe46b', '#e6fff3', '#ff7eb0'), ('#ff9a76', '#8a4fd6', '#fff1e6', '#7df0c8'), ('#5b3fa8', '#ffb84d', '#e9defc', '#4de3e0'), ('#9fe8ff', '#ff7a9c', '#f5fdff', '#8c6bff'), ('#e84393', '#ffd95a', '#ffe8f4', '#52e0c4'), ('#7fd66b', '#ff6fa8', '#f3ffe9', '#5a6cff'), ('#fff3d6', '#ff8a5c', '#ffffff', '#53c7f5'), ('#3a3560', '#a6ff6b', '#cfc9f2', '#ff6fb5'), ('#ffc6a0', '#4db6a8', '#fff7ee', '#e65ca8'), ('#6fe0d2', '#f7657d', '#f0fffc', '#ffcf4a'), ('#c6b6ff', '#ff9d5c', '#f7f4ff', '#3fcf9e'), ('#ff5e7e', '#5ad1ff', '#ffe9ed', '#ffe37a'), ('#f4e04d', '#3aa0e8', '#fffde0', '#ff7ac0'), ('#a24fd0', '#ffcbe6', '#f3e2ff', '#76f0a0'), ('#ff8fd0', '#38c6b4', '#fff0fa', '#7a6cff')]
BODY = {   # parts, then where things go: face z, face half width, top z, side x, side z, back y
    'ball': ([('a', (0, 0, .95), (.8, .74, .78))], (1.02, .34, 1.7, .74, .9, .7)), 'egg': ([('a', (0, 0, .85), (.72, .68, .72)), ('a', (0, 0, 1.3), (.56, .54, .62))], (1.3, .27, 1.9, .66, .95, .66)),
    'pear': ([('a', (0, .03, .72), (.86, .78, .66)), ('a', (0, 0, 1.42), (.5, .48, .5))], (1.45, .24, 1.9, .78, .8, .76)), 'drop': ([('a', (0, 0, .78), (.8, .74, .72)), ('p', [(0, 0, 1.2), (0, .02, 1.75), (.12, .04, 2.1), (.32, .04, 2.22)], [.58, .28, .13, .06])], (.98, .31, 1.65, .74, .8, .7)),
    'tall': ([('p', [(0, 0, .62), (0, 0, 1.25), (0, 0, 1.85)], [.6, .57, .5])], (1.72, .25, 2.33, .58, 1.1, .56)), 'loaf': ([('a', (-.42, 0, .66), (.64, .62, .6)), ('a', (.42, 0, .66), (.64, .62, .6)), ('a', (0, 0, .74), (.8, .64, .62))], (.84, .36, 1.32, 1.0, .62, .6)),
    'square': ([('a', (x, y, z), .36) for x in np.linspace(-.42, .42, 5) for y in (-.26, 0, .26) for z in np.linspace(.48, 1.4, 5)], (1.14, .33, 1.7, .78, .85, .62)), 'lobes': ([('a', (-.36, 0, 1.36), (.45, .5, .5)), ('a', (.36, 0, 1.36), (.45, .5, .5)), ('a', (0, 0, .85), (.72, .64, .66))], (1.24, .33, 1.74, .7, .8, .62)),
    'cone': ([('p', [(0, 0, .5), (0, 0, 1.05), (0, 0, 1.6), (0, 0, 2.0)], [.84, .62, .38, .2])], (1.02, .28, 2.1, .74, .66, .8)), 'nut': ([('a', (0, 0, .62), (.7, .64, .56)), ('a', (0, -.03, 1.5), (.62, .56, .54))], (1.5, .28, 2.0, .64, .7, .62)),
    'stack': ([('a', (0, 0, .48), (.78, .7, .42)), ('a', (0, 0, 1.05), (.66, .6, .4)), ('a', (0, 0, 1.58), (.5, .47, .4))], (1.58, .23, 1.95, .7, .95, .68)), 'dome': ([('a', (0, 0, .5), (.9, .82, .36)), ('a', (0, 0, .82), (.86, .78, .72))], (.92, .35, 1.52, .84, .6, .78)),
    'lean': ([('p', [(-.12, 0, .62), (0, 0, 1.15), (.22, 0, 1.7)], [.66, .6, .46])], (1.52, .24, 2.12, .62, .85, .62)), 'bell': ([('p', [(0, 0, .4), (0, 0, .8), (0, 0, 1.4), (0, 0, 1.75)], [.66, .64, .54, .4]), ('a', (0, 0, .4), (.78, .74, .3))], (1.38, .28, 2.12, .62, .95, .66)),
    'five': ([('a', (.0, 0, 1.0), (.62, .5, .62))] + [('p', [(0, 0, 1.0), (1.0 * math.cos(q), 0, 1.0 + .95 * math.sin(q))], [.42, .2]) for q in np.radians([90, 18, 162, 234, 306])], (1.06, .26, 1.95, .8, 1.25, .46)), 'ring': ([('p', [(.62 * math.sin(q), 0, .98 - .62 * math.cos(q)) for q in np.linspace(0, 2 * pi, 17)], [.36 + .06 * math.cos(q * 1) * -1 for q in np.linspace(0, 2 * pi, 17)])], (1.62, .27, 2.0, .98, .95, .36))}

def arms(w, k, sx, sz, r):
    a = 'b' if r.random() < .5 else 'a'; x = sx * .92
    if k == 'nub': w.e(a, (sx, -.22, sz + .1), (.17, .2, .24), (0, 28, 0), 1)
    if k == 'mitt': w.p(a, [(x, -.1, sz + .2), (sx + .24, -.3, sz + .02), (sx + .2, -.48, sz + .1)], .1, .1, 1); w.e('d', (sx + .2, -.52, sz + .16), (.19, .16, .2), (0, 0, 0), 1)
    if k == 'noodle': w.p(a, [(x, -.05, sz + .25), (sx + .42, -.1, sz + .35), (sx + .5, -.2, sz - .15), (sx + .34, -.3, .16)], .08, .07, 1); w.e('d', (sx + .34, -.32, .15), (.16, .18, .12), (0, 0, 0), 1)
    if k == 'up': w.p(a, [(x, -.05, sz + .2), (sx + .34, -.12, sz + .42), (sx + .4, -.16, sz + .9)], .1, .075, 1); w.e('d', (sx + .4, -.18, sz + 1.0), (.15, .13, .16), (0, 0, 0), 1)
    if k == 'flap': w.blade(a, (x, -.02, sz + .25), (sx + .5, .05, sz - .25), .2, (.1, -1, .2), 1, 'round', 0, 'd', .06)
    if k == 'wave': w.p(a, [(x, -.1, sz + .2), (sx + .4, -.22, sz + .1), (sx + .62, -.25, sz + .55)], .09, .07); w.e('d', (sx + .63, -.26, sz + .66), .14); w.e(a, (-sx, -.2, sz + .05), (.15, .18, .22), (0, -28, 0))
def feet(w, k, sx, r):
    x = min(.42, sx * .5); f = 'b' if r.random() < .6 else 'd'
    if k == 'flop': w.e(f, (x, -.45, .13), (.24, .4, .14), (0, 0, -14), 1)
    if k == 'round': w.e(f, (x, -.25, .14), (.25, .3, .17), (0, 0, 0), 1)
    if k == 'toes': w.e(f, (x, -.3, .15), (.27, .3, .17), (0, 0, 0), 1); [w.e('d' if f == 'b' else 'b', (x + .15 * i, -.58, .12), .1, (0, 0, 0), 1) for i in (-1, 0, 1)]
    if k == 'three': [w.e(f, (q, -.35 + .1 * abs(q), .14), (.2, .28, .16)) for q in (-.5, 0, .5)]
    if k == 'many': [w.e(f, (q, y, .12), (.13, .16, .14)) for q in np.linspace(-sx * .8, sx * .8, 5) for y in (-.42, .3)]
    if k == 'one': w.e(f, (0, -.25, .16), (.46, .5, .19))
    if k == 'stilts': w.p(f, [(x * .8, 0, .3), (x, .0, -.35), (x, -.05, -.62)], .1, .09, 1); w.e('d', (x, -.17, -.66), (.2, .32, .13), (0, 0, 0), 1)
    if k == 'springs': w.p(f, [(x + .12 * math.cos(q * 2.1), .12 * math.sin(q * 2.1), .3 - .1 * q) for q in range(9)], .065, .065, 1); w.e('d', (x, -.1, -.62), (.2, .26, .11), (0, 0, 0), 1)
def top(w, k, z, hw, r):
    A_, B_ = ('a', 'd') if r.random() < .5 else ('b', 'c')
    if k == 'leaves': pass
    if k == 'flops': w.blade(A_, (.28, 0, z - .1), (.95, .02, z - .55), .19, (.2, -1, .2), 1, 'round', -.12, None, .07, 'skin', B_)
    if k == 'paddles': w.ear(A_, B_, .26, z - .16, .24, .42, 24)
    if k == 'tall': w.ear(A_, B_, .2, z - .14, .15, .56, 9)
    if k == 'dishes': w.ear(A_, B_, .42, z - .32, .34, .34, 58)
    if k == 'spiky': w.ear(A_, B_, .32, z - .2, .2, .4, 36, .03, 'point')
    if k == 'buttons': w.e(A_, (.36, 0, z - .06), (.2, .13, .2), m=1); w.ball(B_, (.36, -.09, z - .05), (.12, .07, .12), 1)
    if k == 'onebig': w.ear(A_, B_, .0, z - .12, .2, .46, 16); 
    if k == 'bobbles': w.hairs('b', [[(.15, 0, z - .1), (.24, -.02, z + .3), (.5, -.05, z + .52)]], .035); w.ball('d', (.52, -.05, z + .56), .13, 1)
    if k == 'three': [w.hairs('b', [[(0, 0, z - .1), (.22 * i, 0, z + .28), (.36 * i, -.03, z + .55 - .08 * abs(i))]], .03, 0) or w.ball('d', (.37 * i, -.03, z + .6 - .08 * abs(i)), .11) for i in (-1, 0, 1)]
    if k == 'horns': w.horn('#fff0cf', [(.26, 0, z - .16), (.42, -.03, z + .16), (.36, -.06, z + .4)], .11, .03, 1, rings=('d', 4))
    if k == 'unihorn': w.horn('d', [(0, -.1, z - .08), (0, -.2, z + .3), (0, -.12, z + .62)], .13, .035, rings=('w', 5))
    if k == 'nubs': [w.horn('d', [(x, 0, z - .1 - .28 * x * x), (x * 1.15, 0, z + .12 - .28 * x * x)], .085, .06) for x in (-.42, -.21, 0, .21, .42)]
    if k == 'mohawk': [w.blade('d' if i % 2 else 'b', (0, -.28 + .13 * i, z - .07), (0, -.38 + .19 * i, z + .42 - .05 * abs(i - 2)), .1, (1, 0, 0), 0, 'round', 0, None, .05) for i in range(6)]
    if k == 'fan': [w.blade('b' if i % 2 else 'd', (.05 * i, .02, z - .1), (.25 * i, .05, z + .62 - .05 * i * i), .12, (0, -1, 0), 0, 'round', -.1, 'c', .035) for i in range(-3, 4)]
    if k == 'curl': w.p('b', [(0, 0, z - .1), (0, .02, z + .3)] + [(.2 - .2 * (1 - i / 14) * math.cos(i * .5), .02, z + .36 + .2 * (1 - i / 16) * math.sin(i * .5)) for i in range(12)], .1, .05)
    if k == 'mop': [w.blade('b' if i % 3 else 'd', (.14 * math.cos(q), .14 * math.sin(q), z - .02), (.52 * math.cos(q), .02 + .5 * math.sin(q), z - .1 + .1 * (i % 2)), .11, (0, 0, 1), 0, 'round', -.55, None, .03) for i, q in enumerate(np.linspace(0, 2 * pi, 14)[:-1]) if math.sin(q) > -.75]
    if k == 'plume': [w.blade('d', (0, .02, z - .06), (.16 * i, .3, z + .62 - .1 * abs(i)), .07, (0, -1, 0), 0, 'drop', .35, 'b', .03) for i in (-1, 0, 1)]
    if k == 'tuft': [w.e('d', (.12 * i, 0, z + .1 - .05 * abs(i)), (.12, .11, .17), (0, 18 * i, 0)) for i in (-1, 0, 1)]
    if k == 'wings': w.blade('d', (.3, .1, z - .25), (.92, .2, z + .22), .2, (.2, -1, 0), 1, 'fan', 0, 'c', .03, 'wet')
def tail(w, k, yb, r):
    if k == 'ball': w.p('a', [(0, yb - .1, .5), (.3, yb + .3, .45), (.62, yb + .3, .7)], .09, .07); w.e('d', (.72, yb + .28, .85), .22)
    if k == 'curl': w.p('b', [(.1, yb - .1, .45), (.6, yb + .15, .4)] + [(.98 - .27 * (1 - i / 16) * math.cos(i * .5) + .02, yb + .1, .62 + .27 * (1 - i / 16) * math.sin(i * .5 - .6)) for i in range(13)], .13, .045)
    if k == 'fan': [w.blade('d' if i % 2 else 'b', (.1, yb - .1, .55), (.45 + .32 * math.cos(q) + .35 * math.cos(q), yb + .2, .6 + .78 * math.sin(q)), .15, (0, -1, 0), 0, 'round', 0, 'c', .035) for i, q in enumerate(np.linspace(-.25, 1.45, 5))]
    if k == 'two': [w.p('b', [(0, yb - .1, .5), (.5 * s, yb + .3, .5), (1.0 * s, yb + .15, .85), (.95 * s, yb + .1, 1.15)], .1, .06) or w.e('d', (.95 * s, yb + .1, 1.25), .14) for s in (1, -1)]
    if k == 'huge': w.p('b', [(0, yb - .15, .5), (.55, yb + .3, .5), (1.15, yb + .3, .95), (1.2, yb + .2, 1.6), (.85, yb + .1, 1.95)], [.18, .3, .4, .38, .16]); w.e('d', (.82, yb + .1, 2.0), (.2, .2, .22))
    if k == 'beads': [w.e('d' if i % 2 else 'b', (.3 + .26 * i, yb + .12, .42 + .055 * i * i), .2 - .022 * i) for i in range(5)]
    if k == 'flat': w.blade('b', (.1, yb - .1, .45), (1.15, yb + .1, .75), .3, (.0, -1, .3), 0, 'round', .1, 'd', .07)
def mouthy(w, k, z, hw, r):
    m = z - .27
    if k == 'smile': w.mouth(m, .1, .045)
    if k == 'grin': w.mouth(m - .03, .3, .11, 0, .13)
    if k == 'teeth': w.mouth(m - .03, .27, .08, 0, .05, teeth=('fang', (-.18, -.06, .06, .18)), th=.055)
    if k == 'buck': w.mouth(m, .1, .03, teeth=('buck', (-.035, .035)), th=.075)
    if k == 'tusk': w.mouth(m, .19, -.02, teeth=('tusk', (-.12, .12)), th=.07)
    if k == 'onetooth': w.mouth(m, .16, .06, teeth=('fang', (.07,)), th=.065)
    if k == 'oh': w.mouth(m - .02, .06, 0, 0, .06, 1)
    if k == 'wavy': w.mouth(m, .2, .0, .05)
    if k == 'smirk': w.mouth(m, .14, .03, skew=.35, cx=.04)
    if k == 'tongue': w.mouth(m, .15, .06, 0, .05); w.late.append(lambda: (lambda p: p and ball(p + V((.03, -.05 - w.over, -.09)), (.065, .035, .1), mat('#ff7a9c', rough=.3, coat=.4, sss=.3), 4))(w.S.ray((.03, -5, m - .02), (0, 1, 0))[0]))
    if k in ('stub', 'wide', 'duck', 'cone'): w.beak(k, m + .06, dict(stub=.95, wide=.62, duck=.5, cone=.62)[k], 'd', low='b' if r.random() < .5 else None)
    if k == 'snoot': w.e('c', (0, -w.fy * .96, m + .05), (.2, .16, .15)); w.nose(m + .12, .06, '#5a2c44', 1.3); w.mouth(m - .04, .07, .03, .0)
    if k == 'tube': w.p('b', [(0, -w.fy * .85, m + .06), (0, -w.fy - .22, m + .03), (0, -w.fy - .38, m + .1)], .11, .09); w.late.append(lambda: ball((0, -w.fy - .465, m + .125), (.055, .03, .055), mat('#4a2036', rough=.5), 4))
def eyes(w, k, z, hw, c, p, r):
    g = dict(col=c, pupil=p, k=.5 if p == 'round' else .62); lids = r.choice([dict(up=.9, low=-.9), dict(up=.62, low=-.8, tilt=.18), dict(up=.58, low=-.78, tilt=-.2), dict(up=.95, low=-.95), dict(up=.72, low=-.7), dict(up=.52, low=-.7, tilt=.1), dict(upL=.5, upR=.92, low=-.8)]); g.update(lids)
    if k == 'pair': w.eye(hw * .72, z, .155, **g)
    if k == 'big': w.eye(hw * .74, z + .02, .215, **{**g, 'k': .42})
    if k == 'wide': w.eye(hw * 1.28, z + .02, .13, **g)
    if k == 'close': w.eye(.135, z + .02, .15, **g)
    if k == 'tiny': w.eye(hw * .85, z, .075, 'black', k=.8, iris=.96, up=1, low=-1, emb=.3)
    if k == 'one': w.eye(0, z + .05, .27, **{**g, 'k': .4 if p == 'round' else .6})
    if k == 'three': w.eye(hw * .8, z - .03, .125, **g); w.eye(0, z + .22, .125, **g)
    if k == 'odd': w.eye(hw * .72, z + .02, .215, m=False, **g); w.eye(-hw * .82, z - .02, .12, m=False, **g)
    if k == 'four': w.eye(hw * .55, z - .02, .15, **g); w.eye(hw * 1.2, z + .14, .085, **g)
    if k == 'stalks': tz = w.tz; w.p('a', [(.18, -.05, tz - .2), (.3, -.1, tz + .2)], .1, .09, 1); w.e('a', (.32, -.12, tz + .36), .2, m=1); w.eye(0, 0, .17, at=(.33, -.31, tz + .38), turn=.25, emb=.4, **g)
    if k == 'bump': w.e('a', (hw * .85, -.12, w.tz - .1), .24, m=1); w.eye(0, 0, .175, at=(hw * .85, -.35, w.tz - .07), turn=.3, emb=.4, **g)
    if k == 'glow': w.eye(hw * .75, z, .15, **{**g, 'k': .22, 'glow': .5, 'up': .8})
    if k == 'five': [w.eye(x, z + dz, .08, **{**g, 'm': bool(x)}) for x, dz in ((0, .2), (.2, .13), (.33, -.02))]

NAMES = """Bobbins|Moombo:Laughs a second after everyone else.|Gubbly:Hums when it thinks it is alone.|Pomplet:Collects hugs. Never returns them.|Tibbit:Small opinion, large volume.|Snozzle:Smells excitement from a mile off.|Wumby:Falls over on purpose.|Fubble:Has never finished a sentence.|Dorbit:Spins twice before sitting down.|Mooshi:Leans on people it trusts.|Blinko:Winks at the wrong moments.
Earhands|Flaffa:Claps with its ears. Loudly.|Wuffet:Shakes hands without any hands.|Loppadoo:Hugs from a great distance.|Yimyam:Covers its eyes during the good parts.|Flibbit:Waves at itself in puddles.|Oolo:Listens with its whole body.|Earlo:Heard that. And that.|Zuzzle:Fans its friends when it is hot.|Hushaby:Keeps secrets folded up.|Flopsom:Trips over its own hello.
Peepers|Ogglet:Sees both sides of every argument.|Monomo:One eye. Zero blinks.|Triptik:The middle one is the suspicious one.|Winkadoo:Nobody knows which eye to look at.|Glimpy:Peeks first, asks later.|Quizzle:Raises an eyebrow it does not have.|Lookalo:Watching. Fondly.|Lookabee:Stares until you smile.|Squintle:Always reading the small print.|Fivesy:Counts everything in fives.
Wobblers|Bumbo:Gravity is more of a suggestion.|Jiggit:Dances to silence.|Tumlo:Always lands on its bottom.|Swaybo:Never quite standing up.|Weebla:Bounces back. Every time.|Tottle:Late, but charming about it.|Rockabo:Rocks itself to sleep standing.|Tiltsy:Sees the world at an angle.|Doddle:Takes the long way, twice.|Hobnob:Knows everybody. Forgets every name.
Loafers|Squonkle:Professionally comfortable.|Plomp:Sat down in March.|Snuzz:Snores in three languages.|Flumpus:Allergic to stairs.|Lollop:Moves only for snacks and thunder.|Mellozo:Has already forgiven you.|Drowzle:Blinks one eye at a time to save energy.|Lazlump:Will help tomorrow.|Cushby:Best seat in the house. It is the seat.|Yawnder:Contagious yawns. Sorry.
Drifters|Hoverly:Forgot where the floor is.|Floofle:Goes wherever the giggles go.|Aerobo:Afraid of heights. Copes.|Wispo:Arrives sideways.|Bobadrift:Follows people home, politely.|Lullabo:Hums you to sleep by accident.|Zephlo:Never in the same photo twice.|Nimbo:Bumps into ceilings and apologizes.|Ooloo:Floats higher when complimented.|Skimmy:Has never left a footprint.
Topknots|Fringle:Spent all morning on this.|Coiffo:Do not touch the hair.|Zazzy:Dressed for a party you did not hear about.|Twizzet:Points at things with its head.|Plumadoo:Taller than you remember.|Sproingo:Its hair arrives after it does.|Frazzle:Woke up like this. Exactly like this.|Tasselin:Bows first, always.|Crownlet:Politely in charge.|Whiffy:Changes its style mid-conversation.
Grinners|Chompadoo:Smiles with all of it.|Gnashley:Harmless. Terrible at proving it.|Smirkle:Knows what you did.|Beamo:Smiling since it hatched.|Toofus:One tooth. Very proud.|Gigglesnap:Laughs at the word elbow.|Yakkity:Talks in its sleep. And yours.|Grumbo:That is its happy face.|Teeheelo:Starts giggles, denies everything.|Blabbit:Cannot keep a surprise.
Oddlets|Quorb:Nobody asks about the hole.|Zibzab:Made of leftover ideas.|Fizzgo:Changes its mind at high speed.|Wonkle:Slightly wrong in a lovely way.|Jumbix:Assembled in the dark.|Oddsworth:Very formal about being strange.|Plinket:Counts its corners at night.|Mishmo:A bit of everything, mostly nice.|Glonk:The noise it makes is glonk.|Whatsit:Even it does not know.
Bigtails|Swooshi:The tail is driving.|Trailo:Leaves a very clean floor.|Fwump:Uses its tail as a chair.|Curlywig:Wound up and ready to go.|Dragonfluff:Not one bit dragon.|Taffeta:Says goodbye with a flourish.|Swishkin:Knocks things over with love.|Tombolo:Balances by worrying.|Whirly:Chased it once. Caught it.|Flickabee:Taps your shoulder, looks away."""
ROWS = [(l.split('|')[0], [x.split(':', 1) for x in l.split('|')[1:]]) for l in NAMES.split('\n')]
R0 = random.Random(41)
def deck(items, n):
    out = []
    while len(out) < n: q = list(items); R0.shuffle(q); out += q
    return out[:n]
ANY = dict(body=['ball', 'egg', 'pear', 'drop', 'square', 'lobes', 'cone', 'nut', 'dome', 'bell'], arms=['nub', 'mitt', 'flap', 'none', 'up', 'wave', 'noodle'], feet=['flop', 'round', 'toes', 'three', 'one', 'round'], top=['flops', 'paddles', 'tall', 'dishes', 'spiky', 'buttons', 'bobbles', 'horns', 'nubs', 'tuft', 'curl', 'unihorn'], tail=['none', 'none', 'ball', 'curl', 'fan', 'beads', 'flat'], mouth=['smile', 'buck', 'oh', 'wavy', 'smirk', 'stub', 'onetooth', 'snoot', 'tongue', 'duck', 'cone', 'tusk'], eyes=['pair', 'big', 'wide', 'close', 'pair', 'tiny', 'odd'])
OWN = {'Bobbins': dict(body=['ball', 'dome', 'egg', 'lobes', 'square'], tail=['none', 'ball', 'none']), 'Earhands': dict(arms=['none'], top=['earhands'], body=['egg', 'pear', 'ball', 'nut', 'bell'], tail=['none']), 'Peepers': dict(eyes=['one', 'three', 'stalks', 'four', 'bump', 'five', 'odd', 'stalks', 'one', 'bump'], top=['none', 'tuft', 'none', 'nubs', 'none']), 'Wobblers': dict(body=['tall', 'lean', 'pear', 'stack', 'cone'], feet=['one', 'stilts', 'springs', 'round', 'one'], arms=['noodle', 'none', 'nub', 'up']), 'Loafers': dict(body=['loaf', 'dome'], feet=['many', 'round', 'toes', 'none'], arms=['none', 'nub'], eyes=['pair', 'wide', 'close', 'big', 'tiny']), 'Drifters': dict(feet=['none'], arms=['flap', 'none', 'nub', 'flap'], body=['drop', 'bell', 'ball', 'egg', 'lobes'], tail=['none', 'curl', 'fan', 'none'], under=['tassels', 'point', 'fringe', 'none', 'bubbles']), 'Topknots': dict(top=['mohawk', 'fan', 'curl', 'mop', 'plume', 'three', 'unihorn', 'fan', 'mohawk', 'plume'], tail=['none']), 'Grinners': dict(mouth=['grin', 'teeth', 'grin', 'tusk', 'onetooth', 'teeth', 'grin', 'tusk', 'tongue', 'wide'], body=['ball', 'square', 'dome', 'loaf', 'lobes', 'egg']), 'Oddlets': dict(body=['ring', 'five', 'stack', 'square', 'five', 'ring', 'lean', 'lobes', 'nut', 'cone'], feet=['three', 'stilts', 'one', 'springs', 'toes', 'flop']), 'Bigtails': dict(tail=['huge', 'fan', 'curl', 'two', 'flat', 'beads', 'huge', 'two', 'fan', 'curl'], arms=['nub', 'none', 'mitt'])}
SKIN = [('fluff', dict(L=.16), 'Fluff'), ('skin', {}, 'Smooth skin'), ('fuzz', dict(L=.045), 'Velvet'), ('jelly', {}, 'Jelly'), ('bumps', dict(sp=.15, h=.03, tip='c'), 'Soft bumps'), ('fur', dict(L=.09), 'Fur'), ('wool', {}, 'Wool'), ('wet', {}, 'Glossy skin'), ('shag', dict(L=.17), 'Shag'), ('scales', dict(size=.17), 'Scales'), ('matte', {}, 'Powder skin'), ('lumps', dict(sp=.27, h=.075), 'Lumps'), ('spikes', dict(sp=.2, L=.15, r=.05, tip='d', lean=.2), 'Soft spikes'), ('glass', {}, 'Glass'), ('down', dict(L=.07), 'Down'), ('plume', dict(size=.24), 'Feathers'), ('pearl', {}, 'Pearl skin'), ('bands', dict(f=4.4, h=.05), 'Rolls'), ('bigscales', dict(size=.3), 'Big plates'), ('wrinkle', dict(sp=.17), 'Crinkles')]
MARKS = ['plain', 'spots', 'belly', 'dip', 'stripes', 'mask', 'belly', 'rings', 'halves', 'freckles', 'plain', 'belly', 'socks']
cols = {}
for part in ANY: cols[part] = [None] * 100
for f in range(10):
    for part in ANY: cols[part][f * 10:f * 10 + 10] = deck(OWN[FAM[f]].get(part, ANY[part]), 10)
pals, skins_, marks, irises, pups = [], [], deck(MARKS, 100), deck(['brown', 'amber', 'gold', 'green', 'blue', 'violet', 'teal', 'orange', 'pink', 'red', 'ice', 'lime', 'grey'], 100), deck(['round', 'round', 'round', 'slit', 'wide', 'round', 'cat', 'round', 'gecko', 'round', 'key'], 100)
for f in range(10): a = f * 7 % 25; pals += [PAL[(a + i * 3) % 25] for i in range(10)]; skins_ += [SKIN[(f * 3 + i * 7) % 20] for i in range(10)]
FIX = {57: dict(skin=SKIN[2]), 90: dict(mark='stripes', skin=SKIN[2]), 88: dict(mark='stripes'), 5: dict(mark='mask'), 28: dict(pal=PAL[2]), 84: dict(pal=PAL[4]), 77: dict(top='spiky'), 67: dict(body='egg', pal=PAL[19]), 100: dict(mark='belly', skin=SKIN[5]), 72: dict(eyes='big'), 98: dict(body='loaf', pal=PAL[7])}
# Skins chosen later, after Ryan ranked them. The phone cuts these (world/dress.js), so there is nothing to sculpt here.
WORN = {n: (k, {}, l) for k, l, L in (('shimmer', 'Shimmer', 'Fivesy Aerobo Swishkin'), ('keeled', 'Ridged', 'Dorbit Toofus'), ('jagged', 'Jagged', 'Bumbo Fringle'), ('bristles', 'Bristles', 'Hobnob'), ('twists', 'Twists', 'Squonkle Zazzy'), ('ruffled', 'Ruffled', 'Wumby'), ('downy', 'Downy', 'Smirkle')) for n in L.split()}
def recipe(i): return {**{p: cols[p][i] for p in ANY}, 'pal': pals[i], 'skin': skins_[i], 'mark': marks[i], 'iris': irises[i], 'pupil': pups[i], 'under': (OWN[FAM[i // 10]].get('under') or ['none'])[i % 5 % len(OWN[FAM[i // 10]].get('under') or [1])], 'seed': i, **FIX.get(i + 1, {}), **({'skin': WORN[n]} if (n := ROWS[i // 10][1][i % 10][0]) in WORN else {})}
def make(i):
    q = recipe(i); r = random.Random(q['seed'] * 97 + 5); w = W(*q['pal']); parts, (fz, hw, tz, sx, sz, yb) = BODY[q['body']]; w.tz = tz; w.fy = .6; w.az = r.choice([-10, -16, -22]); fam = FAM[i // 10]
    for t in parts: w.p('a', t[1], t[2]) if t[0] == 'p' else w.e(*t)
    w.fy = {'ball': .74, 'egg': .6, 'pear': .47, 'drop': .73, 'tall': .52, 'loaf': .63, 'square': .64, 'lobes': .58, 'cone': .64, 'nut': .57, 'stack': .47, 'dome': .77, 'lean': .5, 'bell': .55, 'five': .47, 'ring': .4}[q['body']]
    arms(w, q['arms'], sx, sz, r); feet(w, q['feet'], sx, r); tail(w, q['tail'], yb, r)
    if q['top'] == 'earhands':
        s = r.random() < .5; w.p('b' if s else 'a', [(.3, 0, tz - .2), (.72, -.02, tz + .12), (1.02, -.1, tz - .3), (1.02 + .1 * r.random(), -.2, sz + .1)], [.11, .12, .1, .09], None, 1); x = 1.08; [w.e('d', (x + dx, -.26, sz + dz), .1 if dz else .15, m=1) for dx, dz in ((0, 0), (-.13, -.1), (0, -.16), (.13, -.1))]
        if r.random() < .5: [w.e('d', (.1 * k_, 0, tz + .03), (.07, .07, .13), (0, 15 * k_, 0)) for k_ in (-1, 0, 1)]
    else: top(w, q['top'], tz, hw, r)
    if fam == 'Drifters':
        w.lift = .45
        if q['under'] == 'tassels': [w.p('b', [(.42 * math.cos(a), .42 * math.sin(a), .35), (.46 * math.cos(a), .46 * math.sin(a), .05), (.38 * math.cos(a + .4), .38 * math.sin(a + .4), -.25)], .09, .05) or w.e('d', (.38 * math.cos(a + .4), .38 * math.sin(a + .4), -.3), .09) for a in np.linspace(.3, 2 * pi + .3, 7)[:-1]]
        if q['under'] == 'point': w.p('a', [(0, 0, .5), (0, .05, .05), (.12, .05, -.25), (.3, .05, -.3)], [.45, .22, .1, .05])
        if q['under'] == 'fringe': [w.e('b', (.6 * math.cos(a), .55 * math.sin(a), .3), (.13, .13, .2)) for a in np.linspace(0, 2 * pi, 13)[:-1]]
        if q['under'] == 'bubbles': [w.ball('d', (x, -.1, z), r_) for x, z, r_ in ((-.2, .0, .13), (.18, -.12, .09), (0, -.32, .06))]
    mk = q['mark']; cz = (fz + .3) / 2 - .05
    if mk == 'belly' and q['body'] not in ('ring', 'five'): w.patch('c', (0, -w.fy, min(cz, fz - .52)), (sx * .62, .6, .36), .1, 0, 0)
    if mk == 'spots': w.spots('b', .34, (.07, .12), lambda P: P[:, 1] > -.35)
    if mk == 'freckles': w.spots('d', .2, (.025, .05), lambda P: P[:, 1] > -.4)
    if mk == 'rings': w.spots('c', .42, (.07, .1), lambda P: P[:, 1] > -.35, 'b')
    if mk == 'stripes': w.stripes('b', (0, .3, 1), 13, .66, .5, lambda P: 1. * (P[:, 1] > -.25))
    if mk == 'dip': w.fade('b', (0, 0, -1), -.95, -.35)
    if mk == 'socks': w.fade('d', (0, 0, 1), tz - .5, tz - .1)
    if mk == 'halves': w.mark('b', lambda P: step(-.05, .05, P[:, 0] + .12 * np.sin(P[:, 2] * 5)) * (P[:, 1] > -9))
    if mk == 'mask': w.patch('c', (0, -w.fy, fz - .06), (hw * 1.75, .55, .36), .08, 0, 0)
    eyes(w, q['eyes'], fz, hw, q['iris'], q['pupil'], r); w.sm = 45 if q['body'] == 'square' else 14
    mouthy(w, q['mouth'], fz if q['eyes'] not in ('stalks', 'bump') else fz + .12, hw, r)
    if q['mouth'] not in ('grin', 'teeth') and r.random() < .5: w.blush(hw * 1.15, fz - .2)
    if fam == 'Oddlets' and q['body'] == 'ring': w.vox = .012
    k, kw, _ = q['skin']; w.skin(k, **kw); return w
for f, (fam, L) in enumerate(ROWS):
    for j, (n, line) in enumerate(L): SPEC[n] = ((lambda i: lambda: make(i))(f * 10 + j), fam, recipe(f * 10 + j)['skin'][2], line); ORDER.append(n)
if __name__ == '__main__':
    import time, traceback; out, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); sel = sys.argv[4:]
    for i, n in enumerate(ORDER):
        f = f'{out}/{i + 1:03d}.png'
        if (sel and str(i + 1) not in sel) or os.path.exists(f): continue
        t = time.time()
        try: render(n, f, size, spp); print('DONE', i + 1, n, round(time.time() - t), flush=True)
        except Exception: print('FAIL', i + 1, n, traceback.format_exc()[-500:], flush=True)
