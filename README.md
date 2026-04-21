# Visor de Markdown

## Uso rapido

1. Antes de abrir la pagina, ejecuta:

```bash
npm run update-docs
```

2. Luego abre `index.html` en el navegador.

## Cuando agregues nuevos .md

Cada vez que agregues o edites archivos dentro de `docs/` o sus subcarpetas, vuelve a ejecutar:

```bash
npm run update-docs
```

Despues recarga `index.html` para ver los cambios.

## Alternativa sin npm

Si prefieres, puedes ejecutar directamente:

```bash
node scripts/update-manifest.js
```
