import { DatabaseSync, backup } from "node:sqlite";
import { homedir } from "node:os";
import { existsSync, renameSync, copyFileSync, constants } from "node:fs";
import { resolve } from "node:path";
process.umask(0o077);
const file = resolve(process.env.THINKLE_DB || homedir() + "/.thinkle.sqlite");
const [action, target] = process.argv.slice(2);
if (!target || !["backup", "restore"].includes(action))
  throw Error("Use npm run backup -- FILE or npm run restore -- FILE");
const source = action === "backup" ? file : resolve(target);
const destination = action === "backup" ? resolve(target) : file;
if (source === destination || destination === file + ".parent")
  throw Error("Choose a separate file");
const db = new DatabaseSync(source, { readOnly: true });
if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
  throw Error("Invalid database");
db.prepare("SELECT id,rev,data FROM saves LIMIT 1").all();
if (action === "backup") {
  if (existsSync(destination)) throw Error("Backup exists");
  await backup(db, destination);
} else {
  const temp = destination + ".restore-" + Date.now();
  await backup(db, temp);
  if (existsSync(file))
    copyFileSync(file, file + ".before-" + Date.now(), constants.COPYFILE_EXCL);
  renameSync(temp, file);
}
db.close();
console.log("Done", destination);
