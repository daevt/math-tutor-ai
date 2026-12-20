import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { compare } from "./math-teaching-assistant/skills/knowledge-indexing/scripts/compare.mjs";

// Deterministic, uncompressed ZIP with UTF-8 paths. No external dependencies.
function utf8(value) {
  return Array.from(encodeURIComponent(value).replace(/%([A-F0-9]{2})/g,
    (_, code) => String.fromCharCode(parseInt(code, 16))), ch => ch.charCodeAt(0));
}

function crc32(bytes) {
  let result = -1;
  for (const byte of bytes) {
    result ^= byte;
    for (let bit = 0; bit < 8; bit++)
      result = (result >>> 1) ^ (result & 1 ? 0xedb88320 : 0);
  }
  return (result ^ -1) >>> 0;
}

function pack(files) {
  const short = n => [n & 255, (n >>> 8) & 255];
  const long = n => [...short(n), ...short(n >>> 16)];
  const body = [], central = [];
  const paths = Object.keys(files).sort();
  for (const path of paths) {
    const name = utf8(path), data = utf8(files[path]);
    const common = [...short(20), ...short(0x800), ...short(0), ...short(0), ...short(0x21),
      ...long(crc32(data)), ...long(data.length), ...long(data.length), ...short(name.length), ...short(0)];
    central.push(...long(0x02014b50), ...short(20), ...common, ...short(0), ...short(0),
      ...short(0), ...long(0), ...long(body.length), ...name);
    body.push(...long(0x04034b50), ...common, ...name);
    for (const byte of data) body.push(byte);
  }
  return Uint8Array.from(body.concat(central, long(0x06054b50), short(0), short(0),
    short(paths.length), short(paths.length), long(central.length), long(body.length), short(0)));
}

function check(files) {
  const fail = msg => { throw new Error(msg); };
  const manifest = JSON.parse(files["plugin.json"]);
  if (manifest.$schema !== "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json" ||
      manifest.name !== "math-teaching-assistant" || !/^\d+\.\d+\.\d+$/.test(manifest.version))
    fail("Invalid manifest");
  const ext = manifest.extensions["com.openai"], ui = ext.interface;
  if (ui.shortDescription.length > 30 || ui.displayName.length > 30 ||
      ui.category !== "Education & Research" || ui.defaultPrompt.length > 3 ||
      ui.defaultPrompt.some(p => !p.trim() || p.length > 128)) fail("Invalid plugin metadata");
  const apps = JSON.parse(files[ext.apps.slice(2)]).apps;
  if (!/^connector_[a-z0-9_-]+$/.test(apps["google-drive"].id)) fail("Invalid Google Drive app");
  for (const img of [ui.logo, ui.composerIcon])
    if (!files[img.slice(2)]?.includes('viewBox="0 0 256 256"')) fail("Invalid icon");
  const skills = new Set();
  for (const [path, data] of Object.entries(files)) {
    if (!/^(plugin\.json|\.app\.json|assets\/math\.svg|skills\/[a-z0-9-]+\/(SKILL\.md|references\/[a-z0-9-]+\.md|scripts\/compare\.mjs))$/.test(path))
      fail("Unexpected file " + path);
    if (/(?:drive\.google\.com|docs\.google\.com|@gmail\.com|Bearer |BEGIN PRIVATE KEY)/i.test(data))
      fail("Possible private material in " + path);
    if (!path.endsWith("/SKILL.md")) continue;
    // This project's YAML frontmatter uses two scalar fields and JSON-quoted descriptions.
    const header = data.match(/^---\nname: ([a-z0-9-]+)\ndescription: ("[^\n]+")\n---\n/);
    if (!header || header[1] !== path.split("/")[1] || !JSON.parse(header[2]).trim() ||
        skills.has(header[1]) || utf8(data).length > 1048576) fail("Invalid skill " + path);
    skills.add(header[1]);
    for (const match of data.matchAll(/(?:references|scripts)\/[\w.-]+\.(?:md|mjs)/g))
      if (!files["skills/" + header[1] + "/" + match[0]]) fail("Missing " + match[0]);
  }
  if (skills.size !== 8) fail("Expected eight skills");
  return manifest.version;
}

function runTests(compare) {
  const sample = (id, name, parent = "d", modified = "2026-01-01T00:00:00Z") => ({id,name,parent,modified});
  const snapshot = (files, complete = true, roots = ["d"]) => ({files,complete,roots});
  const old = snapshot([sample("1","A"),sample("2","B")]);
  function assert(value, label) { if (!value) throw new Error(label); }
  const next = snapshot([sample("1","A2","e","2026-02-01T00:00:00Z"), sample("3","B")]);
  const diff = compare(old, next);
  assert(diff.added[0].id === "3" && diff.missing[0].id === "2", "same title, different ID");
  assert(diff.changed[0].fields.join() === "name,parent,modified", "move, rename, modification");
  assert(!compare(old, old).changed.length, "unchanged");
  assert(!compare(old,snapshot([],false)).missing.length, "partial scan");
  assert(compare(snapshot([],false),next).firstSeen.length === 2, "incomplete baseline");
  assert(compare(old,snapshot([sample("1","A","d",null)])).uncertain.length === 1, "missing time");
  assert(!compare(old,snapshot([sample("1","A","d","2026-01-01T07:00:00+07:00")])).changed.length, "same time");
  for (const bad of [snapshot([],true,["e"]),snapshot([sample("1","A"),sample("1","B")]),snapshot([{}])]) {
    let rejected = false;
    try { compare(old,bad); } catch { rejected = true; }
    assert(rejected, "invalid input");
  }
  assert(8+12+15+20+20+10+5 === 90 && 6+9+10+15+5 === 45 && 2+2+3+3 === 10,"sample totals");
  assert(10*50+8*30 === 740 && 2*3+1 === 7 && 3-1 === 2,"answer key");
  for (let i=1; i<=100; i++) {
    const x = i / 4;
    assert(x+9/x >= 6 && 2*x+8/x+5 >= 13 && (x+2)**2/x >= 8,"AM-GM sample");
    if (x>1) assert(x+16/(x-1) >= 9,"shifted domain");
    if (x>=4) assert(Math.abs(x+9/x-25/4-(x-4)*(4*x-9)/(4*x)) < 1e-10,"boundary case");
  }
}

const project = fileURLToPath(new URL(".", import.meta.url));
const dir = join(project, "math-teaching-assistant");
const files = {};
function read(folder = "") {
  for (const entry of readdirSync(join(dir, folder), {withFileTypes:true})) {
    if (entry.isSymbolicLink()) throw new Error("Symlinks are not supported");
    const p = folder + entry.name;
    if (entry.isDirectory()) read(p + "/");
    else files[p] = readFileSync(join(dir, p), "utf8").replace(/\r\n/g, "\n");
  }
}
read();
const version = check(files);
runTests(compare);
const zip = pack(files);
const verifyArchive = (z, files)=>{
const u = new DataView(z.buffer,z.byteOffset,z.byteLength);
const assert=v=>{if(!v)throw Error("archive validation failed")};
const n=i=>u.getUint16(i,true),w=i=>u.getUint32(i,true);
const str=(pos,len)=>decodeURIComponent(Array.from(z.slice(pos,pos+len),b=>"%"+b.toString(16).padStart(2,"0")).join(""));
const crc=Array.from({length:256},(_,i)=>{let a=i;for(let k=0;k<8;k++)a=a&1?(a>>>1)^0xedb88320:a>>>1;return a});
let end=z.length-22;assert(w(end)===0x06054b50);let count=n(end+10),p=w(end+16),sorted=Object.keys(files).sort();assert(p+w(end+12)===end&&count===sorted.length);
for(let i=0;i<count;i++){assert(w(p)===0x02014b50);let offset=w(p+42),path=str(p+46,n(p+28)),len=w(p+20);assert(path===sorted[i]&&n(p+10)===0&&w(offset)===0x04034b50&&w(p+24)===len);let start=offset+30+n(offset+26)+n(offset+28);assert(str(offset+30,n(offset+26))===path&&str(start,len)===files[path]);let sum=0xffffffff;for(let k=start;k<start+len;k++)sum=(sum>>>8)^crc[(sum^z[k])&255];assert((~sum>>>0)===w(p+16)&&w(p+16)===w(offset+14));p+=46+n(p+28)+n(p+30)+n(p+32)}
assert(p===end);return {count,bytes:z.length,skills:sorted.filter(t=>t.endsWith('/SKILL.md')).length}};
const summary = verifyArchive(zip,files);
const target = join(project, "dist", "math-teaching-assistant-" + version + ".zip");
mkdirSync(join(project, "dist"), {recursive:true});
writeFileSync(target, zip);
console.log(target, summary);
