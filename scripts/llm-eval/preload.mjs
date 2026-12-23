import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { register } from "tsx/cjs/api";

register();

const require = createRequire(import.meta.url);
const Module = require("node:module");
const stub = fileURLToPath(new URL("./empty.cjs", import.meta.url));
const original = Module._resolveFilename;

// tsx подменяет резолвер при register(). Пустой модуль подставляем уже после этого,
// иначе `server-only` бросает ошибку вне сборки Next.js.
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === "server-only") return stub;
  return original.call(this, request, parent, isMain, options);
};

require(process.argv.includes("dialogues") ? "./dialogues.mts" : "./run.mts");
