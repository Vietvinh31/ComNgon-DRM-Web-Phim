import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';
const files = [
  'apps/user-web/app/portal.tsx',
  'apps/admin-web/app/portal.tsx',
  'packages/ui/auth.tsx',
  'packages/ui/player.tsx',
  'packages/ui/modal.tsx',
];
for (const file of files) {
  let text = readFileSync(file, 'utf8');
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];
  function jsx(node) {
    while (ts.isParenthesizedExpression(node)) node = node.expression;
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(source) === 'Localized')
      return false;
    return ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node);
  }
  function scanComponent(node) {
    function scan(n) {
      if (
        n !== node &&
        (ts.isFunctionDeclaration(n) || ts.isArrowFunction(n) || ts.isFunctionExpression(n))
      )
        return;
      if (ts.isReturnStatement(n) && n.expression && jsx(n.expression))
        edits.push({ start: n.expression.getStart(source), end: n.expression.end });
      ts.forEachChild(n, scan);
    }
    scan(node);
  }
  function walk(n) {
    if (ts.isFunctionDeclaration(n) && n.name && /^[A-Z]/.test(n.name.text)) scanComponent(n);
    if (
      ts.isVariableDeclaration(n) &&
      ts.isIdentifier(n.name) &&
      /^[A-Z]/.test(n.name.text) &&
      n.initializer &&
      ts.isArrowFunction(n.initializer) &&
      jsx(n.initializer.body)
    )
      edits.push({ start: n.initializer.body.getStart(source), end: n.initializer.body.end });
    ts.forEachChild(n, walk);
  }
  walk(source);
  for (const e of edits.sort((a, b) => b.start - a.start))
    text =
      text.slice(0, e.start) +
      '<Localized>{' +
      text.slice(e.start, e.end) +
      '}</Localized>' +
      text.slice(e.end);
  const module = file.startsWith('apps/') ? '../../../packages/ui/i18n' : './i18n';
  if (!text.includes('import { Localized'))
    text = text.replace(
      "'use client';",
      `'use client';\nimport { Localized, LanguageToggle, setAppLanguage } from '${module}';`,
    );
  if (file.includes('user-web') && !text.includes('setAppLanguage(next)'))
    text = text.replace('setLang(next);', 'setLang(next);\nsetAppLanguage(next);');
  if (file.includes('admin-web') && !text.includes('<LanguageToggle'))
    text = text.replace(
      '<header className="admin-topbar">',
      '<header className="admin-topbar"><LanguageToggle/>',
    );
  if (file.endsWith('auth.tsx') && !text.includes('<LanguageToggle'))
    text = text.replace(
      '<header className="auth-header">',
      '<header className="auth-header"><LanguageToggle/>',
    );
  if (!file.endsWith('auth.tsx') && !file.includes('admin-web'))
    text = text.replace('Localized, LanguageToggle, setAppLanguage', 'Localized, setAppLanguage');
  if (!file.includes('user-web')) text = text.replace(', setAppLanguage', '');
  writeFileSync(file, text);
}
for (const app of ['user-web', 'admin-web']) {
  const file = `apps/${app}/app/layout.tsx`;
  let text = readFileSync(file, 'utf8');
  if (!text.includes('LocaleProvider')) {
    text = "import {LocaleProvider} from '../../../packages/ui/i18n';\n" + text;
    text = text.replace(
      '<body>{children}</body>',
      '<body><LocaleProvider>{children}</LocaleProvider></body>',
    );
    writeFileSync(file, text);
  }
}
