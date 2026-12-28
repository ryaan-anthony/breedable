# Creature workshop
Sculpts and photographs creatures in Blender's Python module. Rules: specs/cast.md.

- Install: `pip install bpy openexr scipy pillow pyyaml`
- `whims.py`: the recipes. `python3 whims.py OUT 560 24 5` makes the reference picture of number 5 (`number` in cast.yml).
- `launch.py`: the game pictures. `python3 launch.py OUT Quizzle`, with `--quick` for a rough look. Finished sheets are skipped. Add a species by giving it a mood in `CAST`.
- `export_cast.py`: rewrites data/creatures/cast.yml after a recipe changes.
- The rest are shared parts: bodies, skins, eyes and studio light.

Recipe words: `mark: socks` is a colored top, `dip` is dipped feet, `mask` a pale face, `halves` two-tone. A `top` of paddles, flops, spiky, tall, dishes or buttons is ears and stays with the species; other tops come from the crest gene, except on Earhands and Topknots.

Each species gives three sheets, 5 by 4 cells of 400 px. Light: the shading. Code: red main color, green pale, blue second; the last two cells hold the markings. Extra: red accent, green iris.
Cell order: still, happy, own mood, closed; Tuft, Nubs, Feelers, Curls, Antlers, Spire, Plumes; Stub, Puff, Fan, Ribbon, Lantern; Spots, Stripes, Patches; Swirls, Rings, Stars.

`model.py`: the same bodies in 3D for Inspect, without their skin. `python3 model.py OUT Quizzle.body`, then copy OUT/Quizzle.body.bin to prototype/model/Quizzle.bin. A minute or two each. `Quizzle` alone sculpts the skin too, only to compare with. OUT/raw keeps the plain file, `pack.py` makes the small one.

`bake.py`: the same three sheets, made with the phone's own drawing, for skins only the phone cuts (`WORN` in whims.py). `python3 bake.py OUT Fivesy`, a few minutes each. After a skin changes in cast.yml, `python3 bake.py --wear` notes it in the body file.

Skins: the phone puts them on (world/dress.js), each species' own by default. A new skin is a line in SKINS there, plus a look in KINDS and the shader in world/look.js if it is a new kind. `Moombo.shag` is Moombo's body in the skin of another in its family; that is a trial and not in the game.
Placing: crests sit on the real top of any body, and a Topknot or Bigtail wears the crest or tail gene beside its own (CAST-030). `fit` shrinks a creature until it all shows, and lifts Drifters.
