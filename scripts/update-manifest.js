const fs = require('fs');
const path = require('path');

const rootDir = process.cwd();
const docsDir = path.join(rootDir, 'docs');
const manifestPath = path.join(docsDir, 'manifest.js');

function toUnixPath(value) {
  return value.split(path.sep).join('/');
}

function listMarkdownFiles(dir) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listMarkdownFiles(fullPath));
      continue;
    }

    if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      results.push(fullPath);
    }
  }

  return results;
}

function buildManifest() {
  if (!fs.existsSync(docsDir)) {
    throw new Error('No existe la carpeta docs en la raiz del proyecto.');
  }

  const absoluteFiles = listMarkdownFiles(docsDir).sort((a, b) => a.localeCompare(b));
  const docs = {};
  const files = [];

  for (const absPath of absoluteFiles) {
    const relPath = toUnixPath(path.relative(rootDir, absPath));
    files.push(relPath);
    // Normalizar line endings a \n (los \r rompen Mermaid)
    docs[relPath] = fs.readFileSync(absPath, 'utf8').replace(/\r\n?/g, '\n');
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    files,
    docs,
  };

  const content = 'window.MANIFEST = ' + JSON.stringify(manifest) + ';\n';
  fs.writeFileSync(manifestPath, content, 'utf8');

  return {
    count: files.length,
    files,
  };
}

if (require.main === module) {
  try {
    const result = buildManifest();
    console.log('OK - ' + result.count + ' archivo(s) indexado(s) en docs/manifest.js');
  } catch (error) {
    console.error('ERROR - ' + error.message);
    process.exit(1);
  }
}

module.exports = {
  buildManifest,
  docsDir,
};
