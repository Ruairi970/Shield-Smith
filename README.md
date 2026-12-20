# ShieldSmith

An offline coat of arms editor for Crusader Kings III. This is an unsigned, unofficial Windows x64 preview build. Automated checks use synthetic game content. Paradox Launcher discovery on real player installations and the final result in CK3 still need verification.

[Download Windows setup (.exe)](https://github.com/Ruairi970/Shield-Smith/releases/download/v1.0.0-preview.6/ShieldSmith-Setup-x64.exe) · [Portable ZIP and browser edition](https://github.com/Ruairi970/Shield-Smith/releases/tag/v1.0.0-preview.6) · [Compatibility](docs/Compatibility.md) · [Test results](docs/Verification.md)

![ShieldSmith editor with the House Valemont design and symbol library](docs/ShieldSmith-Preview.png)

## Start on Windows 10 or 11

1. Run **ShieldSmith-Setup-x64.exe** from the [release](https://github.com/Ruairi970/Shield-Smith/releases/tag/v1.0.0-preview.6). It installs for your Windows account and adds a Start menu entry. Windows may identify the publisher as unknown. Only run files from a source you trust.
2. Launch ShieldSmith from Start. For the portable edition, extract the whole Windows ZIP into a new folder and run **ShieldSmith.exe** inside it. Both builds include the runtime.
3. Start with the displayed arms or use **File → New design**. Six sample projects are in `examples`.

**Game content** at the bottom left says **Starter** until a game library is found. Starter images are independent drawings mapped to documented base-game filenames. Their shapes, margins, paint, colours and details can differ in CK3. Choose **Locate Crusader Kings III** and select the main game folder for real artwork. **Linked** means local game files were indexed. It does not certify compatibility.

## New in Preview 6

* Choose **Game** for a preview using the active CK3 artwork, dynasty outline and fabric texture when available. ShieldSmith starts in this view when it detects a game folder and you have no saved mode preference. The button below the shield identifies missing resources and opens content settings.
* Choose **Game → Compare** to line up a local CK3 screenshot with your design. Use the divider to inspect placement, then **Differences** to see where the colours disagree. The [illustrated guide](docs/Game-preview.md) explains alignment and the limits of this comparison.
* The eye button shows 24, 48 and 96 pixel copies of the current view. Previews for recolouring, image import, suggested designs and cadet branches follow the same display choice.
* In Game view, **Use in CK3 → Game preview PNG** saves the clipped design with the available cloth shading. The view, frame and screenshot stay out of your CK3 text.

## House colours and collections

* **Recolour** previews five palettes on the whole design. Cycle the inks, adjust individual colours or keep the field. One undo restores the previous palette.
* **Roll of arms → House card** adds house words to a project and creates a printable PNG. Try “House Ironbell. Our words are ‘We wake the sleeping’.” in the story editor. The card keeps the words. CK3 receives the artwork.
* **Roll of arms → Collection** keeps saved copies separately from recent projects on this device. Select up to twelve arms to print on one sheet or download as a ZIP of editable projects. Keep a backup before clearing app data.
* **Use in CK3** offers five PNG resolutions from 128 to 2048 pixels. Selection and duplication now keep multiple groups separate.

![Six selected houses and their words on a printable roll](docs/Armorial.png)

Read the [editor comparison and illustrated guide](docs/Editor-comparison.md) for the research, remaining gaps and new controls.

## Fantasy heraldry

Try **Describe your house → Bellwater → Suggest designs**. The ferry bell above the water plays on the family name. The ship following stars tells the story of a safe crossing. Select the ship and try “One ship below three stars on navy” to refine that idea.

![Two houses inspired by their stories, two counted designs and four related Moonholt shields with 36-pixel previews](docs/Fantasy-heraldry.png)

* **Give the house a history.** Try “House Ironbell. Our words are ‘We wake the sleeping’.” Select **The summons** for a bell calling over a crescent moon.
* **Name the details that matter.** Try “Two silver wolves facing each other on blue”, “One wolf under three stars” or simply “A gold chevron on blue”. A precise request can yield just one design. **Keep named colours** preserves explicitly assigned inks, including deliberate low contrast.
* **Distinguish a branch.** Open House Moonholt, choose **Cadet branch** and compare the parent with its descendants. Try **Third line** with three stars or change **Branch mark** to Heart. Each mark remains editable.

The [design review](docs/Heraldry-review.md) explains the fantasy and historical sources. The [assistant guide](docs/Roadmap.md) shows the new controls and their limits. The examples folder includes Bellwater, Ironbell and Moonholt’s third line.

## House sigils

Open **Designs → Browse house sigils** to try twelve original houses with the starter library. Search by name or symbol. Each shield opens as editable layers. Change the family's colours, move a symbol or choose **Cadet branch** to make a related house. With CK3 linked, the list depends on which base-game assets are available.

![Twelve editable house sigils with small icon previews](docs/House-sigils.png)

## From story to shield

Open **Describe your house** below the library. Try “A northern explorer discovered a blue dragon under a bright star. Midnight blue, silver and pale gold.” Choose **House sigil**, **Traditional**, **Ornate** or **Minimal** and select **Suggest designs**.

Compare up to four designs at a time. **More designs** shows additional arrangements when available. Choose a favourite and try “use a chevron” or “remove the star and add a crown”. **Use this design** opens it for editing. The [offline assistant](docs/Roadmap.md) uses English rules, library names and tags. It keeps locked layers and can preserve the background. It checks the silhouette at 40 pixels and may adjust colours for contrast.

![Four suggested shields based on a northern explorer's story](docs/House-suggestions.png)

## Bring your own icon

**Import image** is next to the library title. Choose Blocks for a no-mod approximation, Tintable for a single recolourable emblem, or Full colour for a texture with transparency. Both texture modes require a local mod that you can download under **Use in CK3**. See the [illustrated import and installation guide](docs/Image-import.md). These routes still need live game testing.

## Make a design

* Click a **Background**, then add **Symbols** by clicking or dragging. Try searching for “dragon”, “blade” or “night”. Click the star on a tile to favourite it. Right-click to add tags or choose a local name.
* Click a visible part of a symbol to reveal its handles. Drag a corner to resize or use the circular handle to rotate. Hold Shift for 15-degree increments. Hold Alt to ignore snapping. Use the hand or Space and drag to pan. Scroll to zoom.
* Pick a colour in **Properties**. Hover for a preview. Use **Replace throughout design** to change every matching colour reference. The CK3 palette includes loaded named colours.
* **More options** has exact position, independent width and height, and **Show on** for divided fields. **Arrange & mirror** creates copies with adjustable spacing. Select multiple symbols with Shift, or press Ctrl+A. Use Ctrl+G for grouping and Alt-click a layer to select an individual member.
* Drag layers to change stacking. Hidden layers stay in the project and are omitted from CK3 output. Locks, groups, zoom, preview shape, lighting and frame are editor settings.
* Under **Designs**, pick an example, recent design or installed house. **Cadet branch** makes editable variations. **Combine** uses another example or recent project. Open a second house once to make it available. Double-click a section to edit it and use **Return to design** to go back.
* Use **Shield** for a decorative presentation, **Game** to check against installed assets and **Flat** to see the entire square, including artwork beyond the outline.

## Import and apply

1. In CK3, open an editable house, dynasty or title's coat of arms editor. Choose **Copy to Clipboard**.
2. In ShieldSmith, use **File → Paste from CK3**, then **Read clipboard** or Ctrl+V in the field. Open a compatible text file with Ctrl+O or drag it into the app. Unknown fields are kept where possible. For imported text use **File → Save original text** to recover the source.
3. Save a portable project with Ctrl+S. Click **Use in CK3**, review any dependencies and click **Copy to CK3**.
4. In your campaign, choose a house, dynasty or title you have permission to customise. Open the coat of arms editor and select **Paste from Clipboard**. Inspect it before confirming. Keep a separate game save when experimenting. Access and labels can vary by version and campaign.
5. For **Save CK3 file**, copy the full text into the clipboard to paste it later. The game is not expected to open an arbitrary text file. If the in-game editor simplifies divided sections, keep the project and use the optional named definition for authoring a separate mod. Mod definitions belong in the mod's common/coat_of_arms/coat_of_arms folder. Use the exact house or title key.

ShieldSmith never writes to your saves, game, Workshop, launcher database or mod configuration. This build does not directly patch campaigns.

## Recovery and shortcuts

Use Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z to walk through edits. Escape cancels dragging. Use Ctrl+C/V/D for selection copy, paste and duplicate, arrows to nudge, Shift for larger steps and Delete to remove. **File → Projects & versions** restores recent states. Autosave runs after a short pause and is local to the app profile. Keep project files for long-term storage or transfers. A project stores game and mod references and embeds artwork converted through Import image. Save the original image separately.

## Other ways to run

To use the browser edition, extract `ShieldSmith-Browser.zip` and open `ShieldSmith.html` in a current Chromium browser. If clipboard access is blocked, use the text file or paste manually. Folder access is session-only in browsers. Select an unpacked game or mod folder through **Game content**. Automatic Steam scanning, ZIPs and the launcher database are desktop features. Project files can move between builds.

## Developer quick start

The source distribution includes a lockfile. Use Node.js 24 and npm. Run `npm ci` and `npm run build` for the single HTML file in dist. Run `npm start` for Electron or `npm run dev` for a local browser server on port 3000. See [Engineering](docs/Engineering.md) for verification and Windows packaging. A first build needs package downloads. The editor runs offline.

See [Compatibility](docs/Compatibility.md), [Verification](docs/Verification.md) and [Research](docs/Research.md) for limitations. For artwork licence terms see [Illustrations](docs/Illustrations.md) and the per-asset metadata in the source. Starter art includes WappenWiki illustrations under CC BY-NC-SA 3.0. Use them and their adaptations only for non-commercial purposes with attribution and the applicable share-alike terms. CK3 and all installed mod artwork belong to their respective owners.
