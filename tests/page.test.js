// The page itself: every file it asks for exists, and every button does something.
const fs = require("fs"), path = require("path"), vm = require("vm"), { SCRIPTS, ROOT: root } = require("./harness");
const results = [], ok = (passed, what) => results.push({ passed: !!passed, what }), read = f => fs.readFileSync(path.join(root, f), "utf8");
const pages = ["index.html", "privacy.html"], html = pages.map(read).join("\n");
const missing = [...html.matchAll(/(?:src|href)="((?!https?:|#)[^"]+)"/g)].map(m => m[1]).filter(f => !fs.existsSync(path.join(root, f)));
ok(!missing.length, "every file the pages use is here" + (missing.length ? ": missing " + missing : ""));
ok(fs.existsSync(path.join(root, "img/share.png")), "so is the picture for shared links");
const files = fs.readdirSync(path.join(root, "js")), used = [...html.matchAll(/src="js\/([^"]+)"/g)].map(m => m[1]);
ok(files.every(f => used.includes(f)), "no script is left out of the page");
let typo = ""; for (const f of SCRIPTS) try { new vm.Script(read(f), { filename: f }); } catch (e) { typo += f + ": " + e.message; }
ok(!typo, "every script can be read" + (typo && ": " + typo)); ok(/main\.js$/.test(SCRIPTS[SCRIPTS.length - 1]) && /data\.js$/.test(SCRIPTS[0]), "the prices load first and main.js last");
const code = files.filter(f => f !== "data.js").map(f => read("js/" + f)).join("\n") + html;
const buttons = new Set([...code.matchAll(/data-a="([a-z]+)"/g)].map(m => m[1])), handled = new Set([...read("js/main.js").matchAll(/case "([a-z]+)"/g)].map(m => m[1]));
const dead = [...buttons].filter(b => !handled.has(b)), unused = [...handled].filter(b => !code.replace(/case "[a-z]+"/g, "").includes(`"${b}"`));
ok(!dead.length, `all ${buttons.size} kinds of button do something` + (dead.length ? ": not " + dead : "")); ok(!unused.length, "and nothing waits for a button that's gone" + (unused.length ? ": " + unused : ""));
const ids = [...code.matchAll(/\$\("([A-Za-z]+)"\)/g)].map(m => m[1]), gone = [...new Set(ids)].filter(id => !new RegExp(`id="${id}"|\\.id = "${id}"`).test(code));
ok(!gone.length, "every part of the page the code looks for exists" + (gone.length ? ": not " + gone : ""));
module.exports = results;
