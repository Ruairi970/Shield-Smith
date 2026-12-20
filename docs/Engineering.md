# Building and maintaining ShieldSmith

## Build

Use Node.js 24 with npm 11. From the extracted source folder, run the commands below.

```sh
npm ci
npm run build
npm test
npm run e2e
npm run windows
```

If npm asks about package lifecycle scripts, Electron needs its runtime for local desktop testing. The browser and Windows packaging steps can also run after a script-free install with the platform-specific esbuild and resvg optional dependencies present. The browser test uses an installed Chromium-family browser. Set CHROME_BIN to its executable when it is outside the paths in tests/browser.mjs. Tests use a disposable browser context, a temporary fixture tree and port 3456. The visual fixture is the 256×256 PNG in tests/reference.png. Review the output and compare before intentionally setting UPDATE_GOLDEN=1. Never use that flag for verification.

For native integration run `node tests/desktop.mjs` on a machine with a display. Set ELECTRON_BIN to an Electron 41.10.7 executable if using a separately installed runtime. APP_FOLDER optionally targets an extracted package's resources/app directory. This test writes a synthetic design to the system clipboard and creates a temporary Steam tree. Use a test profile away from personal game content. The Linux CI smoke test used a virtual X server. TEST_X11 is for an isolated test environment only. It disables the Chromium process sandbox and GPU for that run. Distributed builds retain sandboxing.

The Windows packaging script downloads the official Electron x64 ZIP at the pinned version and verifies the digest from the installed Electron package. For a cached archive set ELECTRON_WIN_ZIP to its path or place electron-v41.10.7-win32-x64.zip under release. It brands the executable resources, adds the offline editor and the desktop scanner, and creates release/ShieldSmith-Windows-x64.zip. Each packaging run leaves a separate staging tree. Extract the ZIP for testing. It excludes the stock electron.exe and default app. No installer or signing key is required for this portable package. Arrange code signing before broad distribution.

To make a standalone setup executable, run the following from PowerShell on Windows with Inno Setup 6 installed after the portable build. Start with no release/installer folder so files from an old build cannot slip into setup.

```powershell
./scripts/installer.ps1
```

The result is release/ShieldSmith-Setup-x64.exe. The version comes from package.json. The manual GitHub release workflow takes a draft release tag matching the package version prefixed with v. Its Windows job checks the downloaded portable archive against the first job’s digest. It runs tests/installed.ps1 on a disposable Windows runner. The test installs and uninstalls the application and changes the test account’s clipboard. Run this in isolated CI only.

## Components

* src/model.mjs holds the independent document, typed asset references, palette and search metadata, examples, transforms and portable format. Coordinates use the upper left as origin and a unit square. Background is separate. Layers run back to front. Sections hold full subdocuments. Selection, locks and grouping are independent of game serialisation.
* src/script.mjs tokenises and recursively reads ordered clauses. Arrays of entries retain duplicate keys, lists and typed values. The resolution pass handles parents and repeated instances. The writer emits explicit transforms, offsets and depth. A second parse checks syntax before clipboard or file export. Original pasted text remains in the project.
* desktop/main.cjs and preload.cjs expose narrow local IPC functions for scanning, folder choice, indexed bytes and clipboard access. The page has no Node integration. Navigation and window creation are blocked. The HTML has a restrictive content policy and no network dependency.
* desktop/discover.mjs and worker.mjs walk read-only game directories, stream ZIP entries, parse source metadata, and use file size, modification time and ZIP CRC to reuse unchanged records. The catalogue refreshes source by source in the UI. The index and logs live under Electron userData. Restarting a scan terminates the old worker. src/catalog.mjs merges matching virtual paths, colours, labels, definitions and sources. The browser file picker uses the same record parser.
* src/load-worker.mjs and texture.mjs decode assets off the UI thread. BC1, BC2 and BC3 use explicit full-range RGB565 endpoints. Other supported DDS formats use dds-ktx-parser. The preview uses Canvas 2D and browser acceleration where available. src/render.mjs handles channels, colour references, alpha, transforms, masks, depth order, sections, preview paths, lighting and output. Decoded pixels and tinted surfaces use separate byte budgets. The library virtualises rows, decodes visible assets lazily and stores thumbnails for indexed files in IndexedDB. The preview deliberately separates game data from visual presentation.
* src/preview.mjs resolves each preview mode and measures the colour difference between two aligned RGBA images. src/Compare.jsx displays a local split view and difference map. The original screenshot is retained only while the dialog is open. See [Game preview](Game-preview.md) for the shader assumptions and test procedure.
* src/App.jsx hosts commands, project navigation, clipboard, imports and dialogs. stage.jsx handles gestures and guide snapping. inspector.jsx and library.jsx handle properties and virtualised tiles. store.mjs provides history, local recovery and thumbnail persistence. Active drag updates share unchanged sections and commit a single history item on pointer release.
* src/create.mjs generates arrangements and combined documents. src/cadency.mjs remaps colours by brightness across the whole family design and places branch marks. Cadet.jsx compares parent and child. See Roadmap.md for future extension. No backend, service key, external account or model is involved.
* src/suggest.mjs interprets English descriptions and resolves the active catalogue. src/legend.mjs proposes readings from names, places and deeds. src/intent.mjs records a count and pose per motif and checks the placement of visible figures. src/livery.mjs selects colours and adjusts contrast. src/composition.mjs places figures using visible texture bounds, tests for available geometry and scores valid arrangements. src/proofs.mjs renders small comparisons of the shield with and without the figures. It ranks for legibility and variety, checks full-size textures for the selected set and compares matching figures in recent projects. For cadets, it measures how much of each principal layer and each mark survives at small sizes. Describe.jsx handles browsing, revisions, undo and acceptance.
* src/colours.mjs and Recolour.jsx build each palette from the original inks and apply it in one history entry. Book.jsx uses armorial.mjs for words, IndexedDB snapshots and editable archives. sheet.mjs renders cards and collections using the normal shield renderer. The new motto field is project metadata.
* src/houses.mjs supplies the twelve starter sigils as editable documents. The starter shapes in src/preview.mjs and src/render.mjs are generated locally from geometric primitives. Installed textures replace these previews when linked. Only ordinary CK3 references, colours, masks and transforms are exported for these designs.
* src/Import.jsx decodes user images as raster artwork. src/icons.mjs handles palette reduction, block transforms, project checks and the DDS writer. src/pack.mjs bundles the visible imported textures and descriptors using fflate in the frontend. The desktop worker also imports icons.mjs through the parser, so the Windows package includes this module.

## Manual CK3 acceptance protocol

1. Record the exact game version, launcher, DLC, active playset, interface scale and chosen frame. Compare the discovered catalogue to the actual files. Check a local and Workshop mod exporting the same filename with reversed order. Repeat with an override directory, missing dependency and total conversion if installed.
2. Import a solid field, split, three-colour emblem, full-colour emblem, mirrored animal, clockwise rotation, masked overlap, repeated instances, a parent and a divided design. Save the source, project, square render and decorated PNG. Export, reopen and compare.
3. Paste into an editable in-game target on a test campaign. Check the key, selected colours, positioning, order, clipping and references. Copy it back to inspect any rewriting. Save, reload and check a small map icon. Repeat with an existing dynasty, house, cadet branch and title where editing is permitted.
4. Capture the same presentation at native resolution. Align the field corners or mask boundaries using an identical crop. Exclude the decorative frame for an artwork comparison. Use Game → Compare for inspection, then run `node tests/compare.mjs preview.png reference.png` on two aligned RGBA PNGs of identical size for full-resolution metrics. Compare the flat artwork and frame presentation separately. Inspect the largest differences at corners, contacts, gradients and intersections. Record changed assumptions in Research.md.
5. Test the Windows ZIP on Windows 10 and 11 in a clean user account with no Node runtime. Try redirected Documents, external Steam libraries, custom DPI, disconnected drives, a corrupt texture and a large mod collection. Check that no input directories are modified and that a forced shutdown can recover a recent edit.
