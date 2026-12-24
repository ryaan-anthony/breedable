"""Writes data/creatures/cast.yml from the recipes in whims.py and Ryan's picks. Run: python3 export_cast.py"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import whims as H, yaml, collections
LIKED = "Mimbo Gubbly Tibbit Pomplet Snozzle Wumby Dorbit Mooshi Flibbit Earlo Zuzzle Flopsom Ogglet Triptik Glimpy Quizzle Lookalo Fivesy Squintle Bumbo Jiggit Tottle Rockabo Doddle Hobnob Squonkle Plomp Lollop Mellozo Drowzle Lazlump Cushby Aerobo Bobadrift Zephlo Nimbo Ooloo Fringle Coiffo Twizzet Zazzy Plumadoo Sproingo Frazzle Tasselin Crownlet Whiffy Gnashley Chompadoo Smirkle Beamo Toofus Gigglesnap Grumbo Teeheelo Blabbit Quorb Zibzab Wonkle Jumbix Oddsworth Glonk Swooshi Trailo Curlywig Taffeta Dragonfluff Swishkin Whirly Flickabee Tombolo".split()
DESIGN = "Trailo Tombolo Curlywig Glonk Jumbix Wonkle Blabbit Teeheelo Grumbo Mooshi Dorbit Snozzle Mimbo Flibbit Zuzzle Earlo Triptik Glimpy Quizzle Lookalo Fivesy Jiggit Bumbo".split()
SKIN = "Frazzle Trailo Flickabee Whirly Curlywig Glonk Wonkle Blabbit Grumbo Mooshi Snozzle Pomplet Flibbit Zuzzle Earlo Glimpy Quizzle Lookalo Fivesy Bumbo".split()
LAUNCH = "Quizzle Glimpy Lookalo Fivesy Flibbit Earlo Zuzzle Flopsom Snozzle Mooshi Mimbo Dorbit".split()
BODIES = {'ball', 'egg', 'pear', 'loaf', 'square', 'lobes', 'nut', 'dome'}; TESTED = {H.recipe(H.ORDER.index(n))['skin'][2] for n in LAUNCH}
def entry(n):
    i = H.ORDER.index(n); q = H.recipe(i); fam = H.FAM[i // 10]; todo = []
    if q['body'] not in BODIES: todo.append(f"body {q['body']}")
    if fam == 'Drifters': todo.append('floating, with ' + q['under'] if q['under'] != 'none' else 'floating')
    if q['feet'] in ('stilts', 'springs'): todo.append('taller frame for long legs')
    if fam == 'Topknots': todo.append('signature top')
    if fam == 'Bigtails': todo.append('signature tail')
    if q['mark'] == 'halves': todo.append('two-tone halves')
    if q['skin'][2] not in TESTED: todo.append(f"skin {q['skin'][2].lower()}")
    e = dict(release='launch' if n in LAUNCH else 'next' if n in DESIGN and n in SKIN else 'later', line=H.SPEC[n][3], loved=[k for k, s in (('design', DESIGN), ('skin', SKIN)) if n in s], skin=q['skin'][2], skin_recipe=dict(kind=q['skin'][0], **q['skin'][1]), **{k: q[k] for k in ('body', 'eyes', 'pupil', 'mouth', 'arms', 'feet', 'top', 'tail', 'mark')}, **({'under': q['under']} if fam == 'Drifters' else {}), palette=dict(zip(('main', 'second', 'pale', 'accent'), q['pal'])), iris=q['iris'], seed=q['seed'], number=i + 1)
    if n not in LAUNCH: e['needs'] = todo
    return fam, e
if __name__ == '__main__':
    out = collections.OrderedDict((f, {}) for f in H.FAM)
    for n in H.ORDER:
        if n in LIKED: f, e = entry(n); out[f][n] = e
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'creatures', 'cast.yml')
    open(p, 'w').write('# The 71 creatures Ryan chose. Written by figures/export_cast.py; rules in specs/cast.md.\n' + yaml.safe_dump(dict(out), sort_keys=False, default_flow_style=None, allow_unicode=True, width=200))
    L = [e for f in out.values() for e in f.values()]; print(len(L), collections.Counter(e['release'] for e in L), {f: len(v) for f, v in out.items()}, sum(1 for e in L if e.get('needs') == []))
