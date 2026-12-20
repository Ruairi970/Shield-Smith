# Verification and release status

ShieldSmith 1.0 is an unsigned preview. The local development environment is Linux x64. Release packaging also uses GitHub Actions. No live copy of CK3, real Steam account, paid DLC or AGOT installation was available.

## Automated evidence

* **49 Node tests passed.** Cases include a recursive parser, malformed input, typed colours, repeated and textured emblems, negative scale, inheritance, nested data and unknown attributes, canonical round trips, history, locked cadets, search, every arrangement and division, dependency errors and missing content. Fixtures cover uncompressed DDS, BC1, BC2, BC3, pattern and emblem channels, launcher SQLite selection, secondary Steam libraries, DLC ZIPs, load order, replace_path, stale content, and a 12,000-asset synthetic catalogue.
* **Browser workflows passed in headless Chromium.** The suite exercises initial design, search and recolouring, mirrored arrangements, grouping, clipboard and file import, house modification, cadets, section editing, mod selection, export, deletion recovery, and reopening a project after removing a required mod. It also checks click-through transparency, direct drag, single undo, corner scaling, rotation, zoom, grid, 2048 px PNGs, and local recovery.
* **Visual evidence.** The 256 px styled example was compared against a checked-in ShieldSmith fixture with an allowed mean absolute error of three byte levels. A flat render after script export and reimport matched exactly. A separate mirrored DDS fixture with a left-field mask matched three expected RGBA samples before and after reimport. These are application regressions and analytic checks. The fixture is not a CK3 screenshot.
* **Desktop smoke test.** Linux Electron 41.10.7 in a virtual X display loaded the offline editor, accessed its native clipboard, discovered an isolated Steam library, decoded synthetic game and Workshop textures and exported the modded symbol reference. The Windows application uses the same frontend and desktop modules.
* **Community examples.** Three public sample scripts from jaynoe/ck3-heraldry-creator under test/fixtures (designer-random, designer-rotated and emblem-default-colors) parsed as seven, seven and one layers respectively. The second serialisation matched the first in each case. Their textures are not redistributed.

## Preview 6 checks

* The [Game preview fixture](../tests/visual.mjs) uses a zero-alpha DDS pattern, a partially transparent textured emblem, a coloured and masked emblem, four paint strengths, three shading strengths and a separate asymmetric frame. Eight hand-calculated RGBA samples matched within two byte levels on the editor canvas, in the palette dialog, after CK3 export and reimport, and in a downloaded 256 px Game PNG. The test also checks that fully clipped or faded areas cannot select the emblem.
* Switching between Shield, Game and Flat preserved the exported text byte for byte. Opening the icon check produced 24, 48 and 96 px canvases. The styled 256 px regression image had mean absolute error 0.214 against the existing reference.
* In Chromium the comparison rejected invalid PNG data, opened a valid local image, moved the divider and responded to zoom, keyboard nudging and reset. The difference map reported zero for an identical aligned image and a nonzero value after a 15% enlargement. Closing the dialog cleared the screenshot and preserved the original design.
* The texture tests cover uncompressed and run-length encoded TGA, all four image origins, three field weights at zero alpha, malformed packets, automatic outline selection, missing data and the difference map's alpha cutoff. The Linux desktop smoke test loaded a synthetic dynasty mask and cloth through the game scanner and verified that the mask clipped the editor canvas.
* These checks use generated assets and ShieldSmith reference images. No paired CK3 capture and script were available. Use the [comparison guide](Game-preview.md) to verify a particular campaign.

## Preview 5 checks

* All twelve houses in all five new palettes passed validation and text round trips. Checks cover simultaneous ink swaps, named colours, field references, locked symbols and sections, house words and archive filenames.
* Chromium applied a palette, undid and redid it, saved a motto, downloaded a 1650 × 1970 house card and exported six houses on one 2560 × 2062 sheet. It unpacked the ZIP and reopened all six project records in selection order. The test clears local autosaves, opens a saved copy from the separate collection and restores a removed entry. It checks the CK3 script for unwanted house words, exports two 256-pixel images and duplicates two groups without merging them.
* The release workflow requires Windows Server 2025 to compile and silently install the per-user setup, compare installed files with the portable archive, launch the installed application, exercise the clipboard and synthetic content library, and remove the test installation before attaching setup. See the [packaging runs](https://github.com/Ruairi970/Shield-Smith/actions/workflows/preview.yml) for results. Windows 10 and 11 consumer desktops, SmartScreen and live game behaviour need separate checks.

## Preview 4 checks

* The [design review](Heraldry-review.md) used 26 runs of 25 descriptions. Repeating those runs in Chromium with the starter library and Heater shape produced 87 first-page choices across all 26 runs. Preview 3 produced choices in 21 runs. These are targeted regression examples. Getting a result does not establish that it captures every detail of the story.
* The new tests check requested counts and poses, facing pairs, colour choices, story readings, ordinary bands, field divisions, locks, exclusions and missing assets. A split figure formed by two masks counts once. Each of the twelve parent designs produced six branches. All 72 passed local validation and script round trips. A separate rendering check found no remaining visibility cautions with the default branch mark and Heater shape. These are heuristics. Player recognition and in-game readability remain untested.
* In Chromium, the third son prompt opened the option to branch Moonholt. The exported branch retained its wolf and had three hearts. Selecting Bellwater’s crossing and refining the ship retained the chosen subject. A repeated red dragon triggered a recent-project similarity warning. The editor kept the requested red when pinned.
* The [gallery](Fantasy-heraldry.png) uses actual editor renders. The three new example projects were exported from the same designs, reopened and checked against their rendered layers and CK3 scripts.

## Preview 3 checks

* All twelve [house sigils](House-sigils.png) passed validation and retained identical script text through both project save/reopen and CK3 text export/reimport. Tests cover paired masks, mirrored and rotated asymmetric artwork, palette contrast, different styles, layout requests and missing geometric assets.
* The browser selected a style, compared two sets with distinct layouts, restored the previous selection, simplified a design and exported it. The library search found House Moonholt by its wolf. Its script contained the moon disc, wolf and star in order.
* Visual review compared large and 36 px shields for a range of stories. The additional 40 px rendering check estimates legibility in the editor. It cannot predict every game frame, shader or playset.

## Preview 2 checks

* An imported transparent PNG survived project save, reload and full-colour export. The test extracted the actual downloaded ZIP and checked the DDS centre pixel and transparent corner. A two-colour SVG was converted to a tintable emblem. The test verified its colour channels, designer entry and script reference. The no-mod test checked the exported block instances.
* A separate synthetic launcher test unpacked a mixed icon pack, enabled it in a temporary launcher fixture, rescanned with the desktop discovery code and decoded both files. The pixels matched the input buffers. Malformed embedded paths, unsafe version strings, invalid geometry and conflicting icon metadata were rejected.
* The original northern dragon brief produced four distinct validated designs. Other tests cover free-text refinement, missing and fabricated assets, inactive emblems, local tags, exclusions, locked layers, background preservation and deterministic ranking. Chromium also generated suggestions, revised one and saved it as editable heraldry.
* The game has not been run. These checks cannot establish actual designer acceptance, launcher behaviour on Windows, filtering, layer limits or save persistence in CK3.

## Reviews

1. **Usability.** Reviewed rendered editor, library, properties, colour picker, variations, arrangements, content and export views. Reduced layer spacing on shorter screens and checked the initial background row was visible at 1366 × 768, 1440 × 900, 1920 × 1080, 2560 × 1440 and 3840 × 2160. Exercised the compact panel toggles at 390 × 844. Added a content-source indicator and a route back to a missing symbol. No human player study has been performed.
2. **Fidelity.** Corrected a 565 colour expansion discrepancy that could leave mask channels below full intensity. Kept decorative lighting separate from export. Tested masks, offsets, negative transforms and canonical exports. CK3 shader parity, custom colours, real-world load order and designer acceptance of every arrangement still need verification.
3. **Performance and reliability.** Cached preview overlays, reused unchanged documents while dragging, deferred heavy shadows and reduced active preview resolution. The final render restores the full preview. A 32-frame slider run at 1366 × 768 on the two-core headless host measured 58 updates per second in Shield, 58 in Game with starter art, 56 in Flat and 58 in Game with synthetic DDS artwork and cloth. Before limiting the paint pass to each emblem's bounds and reducing the active cloth sampling size to 384 px at normal zoom, the cloth case measured 34 updates per second. Throughput varies by GPU, display, content and system load. The 60 FPS target was not verified. Restarting the scanner cancels the earlier worker. Bad image files are isolated. See Engineering.md for reproduction.

## Before using with a campaign

Validate on Windows with a known set of installed assets. Open the coat of arms editor in a campaign where editing is permitted. Paste, compare the result and confirm in the game only if it looks correct. Use a separate test save for acceptance testing. ShieldSmith does not edit campaign files. For exact restrictions see Compatibility.md and Research.md.
