const path = require("path");
const fs = require("fs/promises");
const extract = require("extract-zip");
(async function(){
  try {
    const zipPath = path.resolve("C:/Users/Sujay/AppData/Local/electron/Cache/5e0e70a0e0fed4233dc44442e29139d03b0ea0c6387fd4fc014de101787c1422/electron-v31.7.7-win32-x64.zip");
    const outDir = path.resolve("S:/Projects/Zeno AI 2.0 - Kimi/tmp-electron-extract");
    console.log("zipPath", zipPath);
    console.log("outDir", outDir);
    await fs.rm(outDir, { recursive: true, force: true });
    await fs.mkdir(outDir, { recursive: true });
    console.log("extract-zip version", require("extract-zip/package.json").version);
    await extract(zipPath, { dir: outDir });
    console.log("extract done");
    const files = await fs.readdir(outDir);
    console.log("root files", files);
    console.log("electron.exe found root:", files.includes("electron.exe"));
  } catch (err) {
    console.error("ERROR", err);
    process.exit(1);
  }
})();