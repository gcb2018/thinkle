import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { mkdir, writeFile } from "node:fs/promises";
const root = homedir() + "/.thinkle-models/pip/";
await mkdir(root + "onnx", { recursive: true });
const revision = "2c4055b12046f11709e9df2c122e59ffbdc2f900";
for (const file of [
  "config.json",
  "tokenizer_config.json",
  "tokenizer.json",
  "onnx/model_quantized.onnx",
]) {
  const res = await fetch(
    "https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/" +
      revision +
      "/" +
      file,
  );
  if (!res.ok) throw Error("Missing model file " + file);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (
    file.endsWith("onnx") &&
    createHash("sha256").update(bytes).digest("hex") !==
      "66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc"
  )
    throw Error("Bad model checksum");
  await writeFile(root + file, bytes, { mode: 0o600 });
}
