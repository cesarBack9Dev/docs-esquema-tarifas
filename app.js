/* =====================================================
   VISOR DE DOCUMENTACIÓN — app.js
   Requiere: mermaid.js, marked.js y docs/manifest.js
   cargados antes en el HTML.
   ===================================================== */

/* ===========================
   REFERENCIAS AL DOM
   =========================== */
const $ = id => document.getElementById(id);

const sidebarEl       = $('sidebar');
const overlayEl       = $('overlay');
const fileTreeEl      = $('file-tree');
const sidebarToggleEl = $('sidebar-toggle');
const themeToggleEl   = $('theme-toggle');
const themeIconEl     = $('theme-icon');
const welcomeEl       = $('welcome');
const markdownBodyEl  = $('markdown-body');

/* ===========================
   TEMA (CLARO / OSCURO)
   =========================== */
function getTheme() {
  return localStorage.getItem('md-viewer-theme') || 'light';
}

function applyTheme(theme, skipMermaidReinit) {
  document.documentElement.setAttribute('data-theme', theme);
  themeIconEl.textContent = theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('md-viewer-theme', theme);
  if (!skipMermaidReinit) {
    initMermaid();
  }
}

themeToggleEl.addEventListener('click', () => {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  // Volver a renderizar el archivo actual para actualizar los diagramas
  const current = location.hash.slice(1);
  if (current) loadFile(current);
});

/* ===========================
   MERMAID
   =========================== */
function getMermaidTheme() {
  return getTheme() === 'dark' ? 'dark' : 'default';
}

function initMermaid() {
  mermaid.initialize({
    startOnLoad: false,
    theme: getMermaidTheme(),
    securityLevel: 'loose',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  });
}

/* ===========================
   SIDEBAR TOGGLE
   =========================== */
let sidebarOpen = true; // estado en escritorio

function isMobile() {
  return window.innerWidth <= 768;
}

sidebarToggleEl.addEventListener('click', () => {
  if (isMobile()) {
    // En móvil: abre/cierra con overlay
    const open = sidebarEl.classList.toggle('mobile-open');
    overlayEl.classList.toggle('visible', open);
  } else {
    // En escritorio: colapsa/expande
    sidebarOpen = !sidebarOpen;
    sidebarEl.classList.toggle('collapsed', !sidebarOpen);
  }
});

overlayEl.addEventListener('click', () => {
  sidebarEl.classList.remove('mobile-open');
  overlayEl.classList.remove('visible');
});

// Si la ventana se redimensiona, limpiar estados inconsistentes
window.addEventListener('resize', () => {
  if (!isMobile()) {
    sidebarEl.classList.remove('mobile-open');
    overlayEl.classList.remove('visible');
  }
});

/* ===========================
   CONSTRUCCIÓN DEL ÁRBOL DE ARCHIVOS
   =========================== */

/**
 * Convierte un array plano de rutas en un árbol anidado.
 * Ej: ["docs/a/b.md", "docs/c.md"]
 *  → { docs: { a: { "b.md": "docs/a/b.md" }, "c.md": "docs/c.md" } }
 */
function buildTree(paths) {
  const root = {};
  for (const path of paths) {
    const parts = path.split('/');
    let node = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i === parts.length - 1) {
        node[part] = path; // hoja: guarda la ruta completa
      } else {
        if (!node[part] || typeof node[part] === 'string') {
          node[part] = {};
        }
        node = node[part];
      }
    }
  }
  return root;
}

/**
 * Renderiza el árbol como elementos del DOM.
 */
function renderTree(node) {
  const fragment = document.createDocumentFragment();
  const entries = Object.entries(node);

  // Carpetas primero, luego archivos; ambos ordenados alfabéticamente
  entries.sort(([aKey, aVal], [bKey, bVal]) => {
    const aIsFile = typeof aVal === 'string';
    const bIsFile = typeof bVal === 'string';
    if (aIsFile !== bIsFile) return aIsFile ? 1 : -1;
    return aKey.localeCompare(bKey, 'es', { sensitivity: 'base' });
  });

  for (const [name, value] of entries) {
    if (typeof value === 'string') {
      // ——— ARCHIVO ———
      const link = document.createElement('a');
      link.className = 'tree-file';
      link.href = '#' + value;
      link.dataset.path = value;
      link.title = value;
      link.innerHTML =
        '<span class="tree-file-icon">📄</span>' +
        '<span class="tree-file-name">' + escapeHtml(name) + '</span>';

      link.addEventListener('click', e => {
        e.preventDefault();
        navigateTo(value);
        if (isMobile()) {
          sidebarEl.classList.remove('mobile-open');
          overlayEl.classList.remove('visible');
        }
      });

      fragment.appendChild(link);
    } else {
      // ——— CARPETA ———
      const folderEl = document.createElement('div');
      folderEl.className = 'tree-folder open';

      const header = document.createElement('div');
      header.className = 'folder-header';
      header.innerHTML =
        '<span class="folder-arrow">▶</span>' +
        '<span class="folder-icon">📁</span>' +
        '<span class="folder-label">' + escapeHtml(name) + '</span>';
      header.addEventListener('click', () => folderEl.classList.toggle('open'));

      const children = document.createElement('div');
      children.className = 'folder-children';
      children.appendChild(renderTree(value));

      folderEl.appendChild(header);
      folderEl.appendChild(children);
      fragment.appendChild(folderEl);
    }
  }

  return fragment;
}

function setActiveFile(path) {
  fileTreeEl.querySelectorAll('.tree-file').forEach(el => {
    el.classList.toggle('active', el.dataset.path === path);
  });
}

/* ===========================
   NAVEGACIÓN Y CARGA DE ARCHIVOS
   =========================== */
function navigateTo(path) {
  // Evita doble carga si ya es el hash actual
  if (location.hash === '#' + path) {
    loadFile(path);
  } else {
    location.hash = path;
  }
}

window.addEventListener('hashchange', () => {
  const path = location.hash.slice(1);
  if (path) loadFile(path);
});

/* ===========================
   CARGA Y RENDERIZADO DE MARKDOWN
   =========================== */
async function loadFile(path) {
  if (!path) return;
  const normalPath = normalizePath(path);

  // Mostrar un indicador de carga
  welcomeEl.hidden = true;
  markdownBodyEl.hidden = false;
  markdownBodyEl.innerHTML =
    '<p style="padding:40px 0;text-align:center;color:var(--fg2);">Cargando…</p>';

  try {
    const text = await fetchText(normalPath);
    await renderMarkdown(text);
    setActiveFile(normalPath);
    // Volver al tope del área de contenido
    $('main').scrollTo({ top: 0, behavior: 'auto' });
  } catch (err) {
    markdownBodyEl.innerHTML = buildErrorHtml(normalPath, err);
  }
}

/**
 * Carga un archivo de texto. Usa XMLHttpRequest para compatibilidad
 * con el protocolo file://, donde fetch() falla en algunos navegadores.
 * En servidores HTTP normales, fetch() sería suficiente.
 */
function fetchText(path) {
  const manifestDocs =
    typeof window.MANIFEST !== 'undefined' &&
    window.MANIFEST &&
    typeof window.MANIFEST.docs === 'object'
      ? window.MANIFEST.docs
      : null;

  if (manifestDocs && typeof manifestDocs[path] === 'string') {
    return Promise.resolve(manifestDocs[path]);
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', path, true);
    xhr.onload = () => {
      // status === 0 es éxito en file://, 200 en HTTP
      if (xhr.status === 200 || xhr.status === 0) {
        resolve(xhr.responseText);
      } else {
        reject(new Error('HTTP ' + xhr.status));
      }
    };
    xhr.onerror = () => reject(new Error('No se pudo leer el archivo'));
    xhr.send();
  });
}

function normalizePath(path) {
  try {
    return decodeURIComponent(path).replace(/^\/+/, '');
  } catch {
    return path.replace(/^\/+/, '');
  }
}

async function renderMarkdown(markdown) {
  // 1. Parsear Markdown → HTML
  const html = marked.parse(markdown);

  // 2. Insertar en el DOM como texto intermedio para encontrar bloques mermaid
  markdownBodyEl.innerHTML = html;

  // 3. Localizar bloques de código con lenguaje "mermaid"
  //    Marked genera: <pre><code class="language-mermaid">...</code></pre>
  const mermaidBlocks = markdownBodyEl.querySelectorAll(
    'pre > code.language-mermaid'
  );

  const pendingDivs = [];
  mermaidBlocks.forEach(codeEl => {
    const diagramCode = codeEl.textContent; // texto seguro, sin escape adicional
    const pending = document.createElement('div');
    pending.className = 'mermaid-pending';
    pending.textContent = diagramCode; // usar textContent evita XSS
    codeEl.closest('pre').replaceWith(pending);
    pendingDivs.push(pending);
  });

  // 4. Re-inicializar mermaid con el tema actual y renderizar diagramas
  initMermaid();
  await renderMermaidDiagrams(pendingDivs);
}

async function renderMermaidDiagrams(divs) {
  let counter = 0;
  for (const el of divs) {
    const id = 'mermaid-' + Date.now() + '-' + counter++;
    // Limpiar \r (Windows line endings) que rompen el parser de Mermaid
    const code = el.textContent.replace(/\r\n?/g, '\n').trim();
    try {
      const { svg } = await mermaid.render(id, code);
      const wrapper = document.createElement('div');
      wrapper.className = 'mermaid-wrapper';
      wrapper.innerHTML = svg;
      el.replaceWith(wrapper);
    } catch (err) {
      console.warn('Mermaid render error:', err);
      const pre = document.createElement('pre');
      pre.className = 'mermaid-error';
      pre.textContent = '⚠ Diagrama Mermaid no válido:\n\n' + code;
      el.replaceWith(pre);
    } finally {
      // Mermaid v10 inyecta SVGs de error directamente en el <body>.
      // Limpiarlos después de cada intento de render.
      cleanupMermaidErrors();
    }
  }
}

/** Elimina los SVGs y contenedores de error que Mermaid v10 inyecta en el body */
function cleanupMermaidErrors() {
  // SVG de error con id que empieza con "d" seguido del id del diagrama
  document.querySelectorAll('body > svg[id]').forEach(svg => {
    if (svg.querySelector('.error-icon') || svg.textContent.includes('Syntax error')) {
      svg.remove();
    }
  });
  // Divs temporales que Mermaid crea para renderizar
  document.querySelectorAll('body > div[id^="d"]').forEach(div => {
    if (div.querySelector('.error-icon') || !div.closest('#layout')) {
      div.remove();
    }
  });
  // Contenedor sandbox de Mermaid
  document.querySelectorAll('body > #mermaid-sandbox, body > iframe#mermaid-sandbox').forEach(el => {
    el.remove();
  });
}

/* ===========================
   UTILIDADES
   =========================== */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildErrorHtml(path, err) {
  return [
    '<div style="padding:40px 0;text-align:center;color:var(--fg2);">',
    '  <p style="font-size:36px;margin-bottom:12px;">⚠️</p>',
    '  <p>No se pudo cargar: <code style="background:var(--code-bg);padding:2px 6px;border-radius:3px;border:1px solid var(--border);">' + escapeHtml(path) + '</code></p>',
    '  <p style="margin-top:8px;font-size:13px;">' + escapeHtml(err.message) + '</p>',
    '  <p style="margin-top:16px;font-size:12px;color:var(--fg3);">',
    '    Ejecuta <code>npm run update-docs</code> para refrescar el índice de archivos y su contenido.',
    '    Si persiste, verifica que la ruta exista o usa un servidor local.',
    '  </p>',
    '</div>',
  ].join('\n');
}

/* ===========================
   INICIALIZACIÓN
   =========================== */
(function init() {
  // 1. Aplicar tema guardado (sin reiniciar mermaid aún)
  applyTheme(getTheme(), true);

  // 2. Inicializar mermaid una sola vez
  initMermaid();

  // 3. Leer el manifiesto (cargado como <script src="docs/manifest.js">)
  //    que define: window.MANIFEST = { files: [...] }
  const files =
    typeof window.MANIFEST !== 'undefined' && Array.isArray(window.MANIFEST.files)
      ? window.MANIFEST.files
      : null;

  if (!files) {
    fileTreeEl.innerHTML =
      '<div class="sidebar-error">' +
      '⚠ No se encontró <code>docs/manifest.js</code>.<br><br>' +
      'Ejecuta <code>npm run update-docs</code> para generar el índice de archivos ' +
      'y recarga la página.' +
      '</div>';
  } else if (files.length === 0) {
    fileTreeEl.innerHTML =
      '<div class="sidebar-error">' +
      'No hay archivos <code>.md</code> en la carpeta <code>docs/</code>.<br><br>' +
      'Añade archivos y ejecuta <code>npm run update-docs</code> para actualizarlos.' +
      '</div>';
  } else {
    const tree = buildTree(files);
    fileTreeEl.appendChild(renderTree(tree));
  }

  // 4. Cargar el archivo indicado en el hash actual (si lo hay)
  const initialHash = normalizePath(location.hash.slice(1));
  if (initialHash) {
    loadFile(initialHash);
  }
})();
