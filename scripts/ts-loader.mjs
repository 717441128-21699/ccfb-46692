// 仅供 `node scripts/selftest.mjs` 使用：把无扩展名的相对导入补成 .ts（Metro 打包不走这里）
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('.') && !/\.[cm]?[jt]s$/.test(specifier)) {
    const parentPath = fileURLToPath(context.parentURL);
    const candidates = [
      new URL(`${specifier}.ts`, context.parentURL),
      new URL(`${specifier}.tsx`, context.parentURL),
      new URL(`${specifier}/index.ts`, context.parentURL),
    ];
    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        return nextResolve(pathToFileURL(fileURLToPath(candidate)).href, context);
      }
    }
  }
  return nextResolve(specifier, context);
}
