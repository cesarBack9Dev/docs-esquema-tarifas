const fs = require('fs');
const { buildManifest, docsDir } = require('./update-manifest');

let timer = null;

function runBuild(reason) {
  try {
    const result = buildManifest();
    console.log('[watch] ' + reason + ' -> manifest actualizado (' + result.count + ' archivos)');
  } catch (error) {
    console.error('[watch] ERROR -> ' + error.message);
  }
}

function scheduleBuild(reason) {
  if (timer) {
    clearTimeout(timer);
  }

  timer = setTimeout(() => {
    runBuild(reason);
    timer = null;
  }, 200);
}

runBuild('inicio');

if (!fs.existsSync(docsDir)) {
  console.error('[watch] ERROR -> no existe la carpeta docs');
  process.exit(1);
}

console.log('[watch] observando cambios en docs/...');

fs.watch(docsDir, { recursive: true }, (eventType, filename) => {
  if (!filename || !filename.toLowerCase().endsWith('.md')) {
    return;
  }

  scheduleBuild(eventType + ': ' + filename);
});
