import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

function parse(snapshot) {
  const valid = value => typeof value === "string" && value.trim().length > 0;
  if (!snapshot || typeof snapshot.complete !== "boolean" ||
      !Array.isArray(snapshot.roots) || !snapshot.roots.length ||
      !snapshot.roots.every(valid) || !Array.isArray(snapshot.files))
    throw new Error("Thiếu phạm vi, trạng thái hoặc danh sách tệp.");
  const files = new Map();
  for (const file of snapshot.files) {
    if (!file || !valid(file.id) || !valid(file.name) || !valid(file.parent) ||
        (file.modified != null && (!valid(file.modified) || !Number.isFinite(Date.parse(file.modified)))))
      throw new Error("Tệp thiếu mã, tên, thư mục cha hoặc sai thời điểm.");
    if (files.has(file.id)) throw new Error("Trùng mã tệp trong danh mục.");
    files.set(file.id, file);
  }
  return {files, roots: JSON.stringify([...new Set(snapshot.roots)].sort())};
}

export function compare(before, after) {
  const a = parse(before), b = parse(after);
  if (a.roots !== b.roots) throw new Error("Phạm vi khác nhau. Hãy dùng cùng thư mục gốc.");
  const complete = before.complete && after.complete;
  const result = {complete, added: [], firstSeen: [], changed: [], missing: [], uncertain: []};
  for (const [id, file] of b.files) {
    const old = a.files.get(id);
    if (!old) {
      (before.complete ? result.added : result.firstSeen).push(file);
      continue;
    }
    const fields = ["name", "parent"].filter(key => old[key] !== file[key]);
    if (!old.modified || !file.modified) result.uncertain.push(id);
    else if (Date.parse(old.modified) !== Date.parse(file.modified)) fields.push("modified");
    if (fields.length) result.changed.push({id, fields, before: old, after: file});
  }
  if (complete) for (const [id, file] of a.files)
    if (!b.files.has(id)) result.missing.push(file);
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 4) throw new Error("Cách dùng: node compare.mjs cu.json moi.json");
  const data = process.argv.slice(2).map(p => JSON.parse(readFileSync(p, "utf8").replace(/^\uFEFF/, "")));
  console.log(JSON.stringify(compare(...data), null, 2));
}
