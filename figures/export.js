// Reads the playable's own sculpting code, so the figures keep the exact shapes of the original cast.
const fs = require('fs'), dir = process.argv[2], G = require(dir + '/genetics.js'), vm = require('vm'), root = { Genetics: G };
vm.runInNewContext(fs.readFileSync(dir + '/art.js', 'utf8').replace("typeof self !== 'undefined' ? self : this", 'root'), { root });
let s = fs.readFileSync(dir + '/render3d.js', 'utf8').replace(/\}\)\(self\);\s*$/, '})(root);');
const rep = (a, b) => { if (!s.includes(a)) throw a; s = s.replace(a, b); };
rep('const add = (a, r0', "let grp = 'body'; const add = (a, r0"); rep('type: x.type || 0 })', 'type: x.type || 0, grp })');
rep("R.h = h; R.s = s;", "grp = 'head'; R.h = h; R.s = s;"); rep('// Ears\n', "\n    grp = 'ear';\n"); rep('// Crest\n', "\n    grp = 'crest';\n"); rep('// Tail:', "\n    grp = 'tail';\n //"); rep('const w = flap * .12;', "grp = 'wing'; const w = flap * .12;");
rep("for (let i = 0; i < 4; i++) { const a = .3", "grp = 'body'; for (let i = 0; i < 4; i++) { const a = .3"); rep("head([0, 1.17 + y, .1], .47, .1, .07);", "head([0, 1.17 + y, .1], .47, .1, .07); grp = 'body';");
rep('let gl, cv', 'root.sculpt = sculpt; let gl, cv');
vm.runInNewContext(s, { root, console, document: { createElement: () => ({ getContext: () => null }) } });
const mk = (sp, crest) => ({ species: sp, slots: { color: ['Clay', 'Clay'], pattern: ['Plain', 'Plain'], ink: ['Cream', 'Cream'], eyes: ['Round', 'Round'], crest: [crest, crest], tail: ['Stub', 'Stub'], size: ['Medium', 'Medium'], aura: ['None', 'None'] } });
const crest = { Pebbybun: 'Tuft', Pebbycub: 'Tuft', Pebbypip: 'Antlers', Cloudymoth: 'Tuft', Cloudykit: 'Tuft', Cloudypuff: 'Curls', Fernykit: 'Tuft', Fernypaw: 'Tuft', Fernyfrond: 'Antlers' };
console.log(JSON.stringify(Object.fromEntries(Object.entries(crest).map(([k, c]) => [k, root.sculpt(mk(k, c), 0, {})]))));
