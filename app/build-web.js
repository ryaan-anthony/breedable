// Gathers the game into www/ for the phone apps. Everything ships inside the app, fonts too, so nothing calls a third party (PRV-005).
const fs = require('fs'), path = require('path'), at = (...p) => path.join(__dirname, ...p), root = (...p) => at('..', ...p), out = (...p) => at('www', ...p);
fs.rmSync(out(), { recursive: true, force: true }); fs.mkdirSync(out('creatures'), { recursive: true }); fs.mkdirSync(out('fonts'));
for (const f of ['world/world.js', 'world/look.js', 'world/nearby.js', 'world/world.css', 'playtests/kit.js', 'playtests/style.css', 'prototype/genetics.js', 'prototype/art.js']) fs.copyFileSync(root(f), out(path.basename(f)));
for (const f of fs.readdirSync(root('prototype/creatures'))) fs.copyFileSync(root('prototype/creatures', f), out('creatures', f));
fs.cpSync(root('prototype/turn'), out('turn'), { recursive: true, filter: f => !path.extname(f) || /\.webp$|turn\.json$/.test(f) });
let css = ''; for (const [pack, family, weights] of [['grandstander', 'Grandstander', [600, 800]], ['nunito-sans', 'Nunito Sans', [600, 800]]]) for (const w of weights) { const f = `${pack}-latin-${w}-normal.woff2`; fs.copyFileSync(at('node_modules/@fontsource', pack, 'files', f), out('fonts', f)); css += `@font-face{font-family:'${family}';font-weight:${w};font-display:swap;src:url(fonts/${f}) format('woff2')}\n`; }
fs.writeFileSync(out('fonts.css'), css);
const policy = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'";
let html = fs.readFileSync(root('world/index.html'), 'utf8').replace(/<link href="https:\/\/fonts[^>]*>/, '<link href="fonts.css" rel="stylesheet">').replace(/<meta name="claude:search"[^>]*>\n/, `<meta http-equiv="Content-Security-Policy" content="${policy}">\n`).replace(/\.\.\/prototype\/(creatures|turn)\//g, '$1/').replace(/\.\.\/(prototype|playtests)\//g, '');
if (/https?:\/\/|\.\.\//.test(html)) throw new Error('The app must not load anything from outside'); fs.writeFileSync(out('index.html'), html); console.log('www ready');
