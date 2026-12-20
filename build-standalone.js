#!/usr/bin/env node
/**
 * 把统一页面 index.html 打包成「单文件 HTML」（scene.css / styles.css / scene.js / app.js 全部内联）。
 *
 * 为什么要这个：手机上很多文件预览器（例如 iOS「文件」App 的预览、聊天软件里的附件预览）
 * 只会把 .html 单独渲染，不会去加载同目录的 CSS / JS，页面就会变成没有样式的白页。
 * 单文件版本可以脱离兄弟文件独立打开，也能直接发给别人；电脑与手机共用同一个页面（弹性布局自适应）。
 *
 * 用法：node build-standalone.js
 * 产物：index-standalone.html
 * 注意：改了 scene.js / app.js / *.css / index.html 之后要重新跑一次。
 */
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const safeScript = (code) => code.replace(/<\/script/gi, '<\\/script');
const safeStyle = (css) => css.replace(/<\/style/gi, '<\\/style');

function inline(htmlFile, outFile) {
  let html = read(htmlFile);
  const skill = read('.agents/skills/frontend-design/SKILL.md').replace(/\r\n/g, '\n')
    .replace(/^---\n[\s\S]*?\n---\n/, '').trim();
  if (!skill) throw new Error('缺少前端设计 Skill');

  html = html.replace(/[ \t]*<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>\r?\n?/g, (m, href) => {
    const css = read(href);
    return '<style data-src="' + href + '">\n' + safeStyle(css) + '\n</style>\n';
  });

  html = html.replace(/[ \t]*<script\s+src="([^"]+)"><\/script>\r?\n?/g, (m, src) => {
    const js = read(src).replace('/* EMBED_FRONTEND_DESIGN */ null', () => JSON.stringify(skill));
    return '<script data-src="' + src + '">\n' + safeScript(js) + '\n</script>\n';
  });

  const banner = '<!-- 单文件构建产物：由 build-standalone.js 从 ' + htmlFile + ' 生成，请改源文件后重新构建 -->\n';
  html = html.replace(/^<!DOCTYPE html>\r?\n?/i, (m) => m + banner);

  fs.writeFileSync(path.join(DIR, outFile), html, 'utf8');
  const left = (html.match(/<link[^>]+rel="stylesheet"|<script\b(?![^>]*\bdata-src\b)[^>]*\bsrc=/g) || []).length;
  console.log(outFile, (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1) + ' KB', '外部引用残留:', left);
  if (left) process.exitCode = 1;
}

inline('index.html', 'index-standalone.html');
