# TrailHelp SG — Tailwind CSS and build

> For the overall project structure, see [ARCHITECTURE.md](ARCHITECTURE.md).

## What `build:css` does

`npm run build:css` runs the following command from `package.json`:

```powershell
tailwindcss -i ./src/input.css -o ./public/styles.css --minify
```

Tailwind scans the configured HTML/JS files for utility classes, combines them
with `src/input.css`, and writes a minified static stylesheet. The build does
**not** modify the HTML, JavaScript, or Tailwind configuration.

## Files used by the build

| File | Role |
|---|---|
| `package.json` | Defines `build:css` and `watch:css`; npm reads the script before invoking the Tailwind CLI |
| `src/input.css` | Tailwind entry point; contains `@tailwind base`, `@tailwind components`, `@tailwind utilities`, and any custom CSS |
| `tailwind.config.js` | Sets the content scan paths, brand colors, and font family |
| `public/index.html` | Scanned for utility classes; also links to `styles.css` |
| `public/trails.js` | Scanned for utility classes used in `className` assignments |
| `node_modules/tailwindcss` | Installed build tool/CLI; not a source file to edit |

The content scan is currently `./public/**/*.{html,js}`. If UI classes are added
in another location, update `tailwind.config.js` or add an appropriate safelist.

## Files generated

| File | Role |
|---|---|
| `public/styles.css` | Generated, minified CSS containing Tailwind's base/components/utilities output; this is the only file written by `build:css` |

`npm run watch:css` writes the same `public/styles.css` file and rebuilds when
watched inputs change. Do not hand-edit `public/styles.css`; change
`src/input.css`, `tailwind.config.js`, or the HTML/JS and rebuild instead.

For this project, commit `public/styles.css` because GitHub Pages serves the
static files directly and does not run the Node/Tailwind build.

## Compiled CSS vs runtime CDN

| Approach | How styling is produced | Advantages | Trade-offs |
|---|---|---|---|
| **Compiled Tailwind (current)** | The CLI scans source files and generates `public/styles.css` before the page is served | Static, minified CSS; no Tailwind runtime or third-party script; works offline; easier to control with CSP; versioned with the repository | Must rebuild after class/config changes; generated CSS must be committed or built by CI; dynamically constructed class names may not be detected |
| **Runtime CDN / Tailwind Play CDN** | The browser loads a Tailwind runtime script from a CDN, which generates styles in the page | Convenient for quick prototypes; no separate CSS build step | Adds runtime JavaScript and network/third-party dependency; can cause loading delay or CSP issues; generally not recommended for production |

A static CSS CDN only hosts CSS; it is different from a **runtime** Tailwind CDN,
which executes code in the browser. The current compiled approach avoids that
runtime dependency and is suitable for GitHub Pages static hosting.

## Commands and verification

```powershell
npm run build:css     # one-off minified build
npm run watch:css     # auto-rebuild on changes (development)
```

After changing classes, `tailwind.config.js`, or `src/input.css`, run
`npm run build:css`, then check that `public/styles.css` changed and is linked by
`public/index.html`. A local verification can compare a fresh compile to the
committed output without editing source files.
