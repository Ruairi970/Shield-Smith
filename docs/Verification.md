# Verification and release status

ShieldSmith 1.0 is an unsigned preview. The build environment is Linux x64 with two virtual CPU cores. No live copy of CK3, real Steam account, paid DLC, AGOT installation or Windows host was available.

## Automated evidence

* **16 Node tests passed.** Cases include a recursive parser, malformed input, typed colours, repeated and textured emblems, negative scale, inheritance, nested data and unknown attributes, canonical round trips, history, locked cadets, search, every arrangement and division, dependency errors and missing content. Fixtures cover uncompressed DDS, BC1, BC2, BC3, pattern and emblem channels, launcher SQLite selection, secondary Steam libraries, DLC ZIPs, load order, replace_path, stale content, and a 12,000-asset synthetic catalogue.
* **Browser workflows passed in headless Chromium.** The suite exercises initial design, search and recolouring, mirrored arrangements, grouping, clipboard and file import, house modification, cadets, section editing, mod selection, export, deletion recovery, and reopening a project after removing a required mod. It also checks click-through transparency, direct drag, single undo, corner scaling, rotation, zoom, grid, 2048 px PNGs, and local recovery.
* **Visual evidence.** The 256 px styled example was compared against a checked-in ShieldSmith fixture with an allowed mean absolute error of three byte levels. A flat render after script export and reimport matched exactly. A separate mirrored DDS fixture with a left-field mask matched three expected RGBA samples before and after reimport. These are application regressions and analytic checks. The fixture is not a CK3 screenshot.
* **Desktop smoke test.** Linux Electron 41.10.7 in a virtual X display loaded the offline editor, accessed its native clipboard, discovered an isolated Steam library, decoded synthetic game and Workshop textures and exported the modded symbol reference. The Windows application uses the same frontend and desktop modules. OS-specific behaviour is unverified.
* **Community examples.** Three public sample scripts from jaynoe/ck3-heraldry-creator under test/fixtures (designer-random, designer-rotated and emblem-default-colors) parsed as seven, seven and one layers respectively. The second serialisation matched the first in each case. Their textures are not redistributed.

## Reviews

1. **Usability.** Reviewed rendered editor, library, properties, colour picker, variations, arrangements, content and export views. Reduced layer spacing on shorter screens and checked the initial background row was visible at 1366 × 768, 1440 × 900, 1920 × 1080, 2560 × 1440 and 3840 × 2160. Exercised the compact panel toggles at 390 × 844. Added a content-source indicator and a route back to a missing symbol. No human player study has been performed.
2. **Fidelity.** Corrected a 565 colour expansion discrepancy that could leave mask channels below full intensity. Kept decorative lighting separate from export. Tested masks, offsets, negative transforms and canonical exports. CK3 shader parity, custom colours, real-world load order and designer acceptance of every arrangement still need verification.
3. **Performance and reliability.** Cached preview overlays, reused unchanged documents while dragging, deferred heavy shadows and reduced active preview resolution. The final render restores the full preview. A 32-frame synthetic slider run at 1366 × 768 on the two-core headless host measured about 34 shaded and 46 flat updates per second. Throughput varies by GPU, display, content and system load. The 60 FPS target was not verified. Restarting the scanner cancels the earlier worker. Bad image files are isolated. See Engineering.md for reproduction.

## Before using with a campaign

Validate on Windows with a known set of installed assets. Open the coat of arms editor in a campaign where editing is permitted. Paste, compare the result and confirm in the game only if it looks correct. Use a separate test save for acceptance testing. ShieldSmith does not edit campaign files. For exact restrictions see Compatibility.md and Research.md.
