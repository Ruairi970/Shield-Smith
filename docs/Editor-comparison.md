# What other heraldry editors let players do

This comparison uses the linked public guides and feature descriptions, checked against the editor and tests in [ShieldSmith Preview 4](https://github.com/Ruairi970/Shield-Smith/tree/c35cb08581368417ea14ed345653cdbf72aefd3d). It covers documented workflows. I did not install each competitor or measure their performance.

| Reference and observed feature | What was missing in Preview 4 | Change in Preview 5 |
| --- | --- | --- |
| [CoaMaker](https://coamaker.com/) offers a palette switch for the whole coat of arms, a motto and adjustable download resolution. | The picker changed one ink at a time. Reversing colours could overwrite an ink before the second change. Standard PNGs always used 2048 pixels. | **Recolour** previews five new palettes alongside the original. Swap two inks or cycle several simultaneously. Standard PNGs have five sizes from 128 to 2048 pixels. |
| [Armoria’s gallery tutorial](https://github.com/Azgaar/Armoria/wiki/Armoria-Tutorial) describes downloading a gallery as a single raster image. [Armoria](https://github.com/Azgaar/Armoria) also supports inscriptions and editable files. | House suggestions and cadets had small previews, but the player could only export one project at a time. | Build a labelled sheet of up to twelve houses in selection order. Save a PNG for a campaign journal and a ZIP of editable projects for future play. |
| [Heraldry Creator](https://github.com/jaynoe/ck3-heraldry-creator#features) proposes house words and keeps collections. | The story interpreter could use words as a theme. The actual motto disappeared when the design opened. Recent files rotated out as new work accumulated. | Quoted words can travel from a description to a house card. Suggest three alternatives from visible symbols. Save a local copy independently of autosave. |
| [CK3 Coat of Arms Editor](https://github.com/Nargodian/CK3CoatOfArmsEditor) lists multi-layer editing, multi-selection, clipboard exchange and a Windows executable. [Inkscape](https://inkscape-manuals.readthedocs.io/en/latest/align-and-distribute.html) distinguishes alignment targets. | ShieldSmith already had most of these controls. Selecting or copying several groups could lose selection or merge unrelated groups. Spacing used texture centres even when artwork had uneven margins. The portable ZIP needed manual extraction. | Keep group membership on copy, use artwork bounds for spacing and selection alignment, and offer a Windows setup executable alongside the portable ZIP. |
| [DrawShield](https://drawshield.net/create/index.html) accepts formal blazon and has a visual catalogue and random examples. | A short English story is supported. A complete heraldic grammar and a catalogue explaining each term are absent. | A searchable visual glossary would help players learn the vocabulary. Formal blazon remains a separate future project. |

## How to use the new tools

### Try a different palette

Open **Recolour** in the top bar. Compare the original, Frost, Wildwood, Embers, Amethyst and Salt sea. Each small shield is the same composition. Click a colour square to change its destination. **Keep backgrounds** excludes field colours in every section. Locked layers keep their stored values. A symbol referencing a background slot continues to follow that slot. Full-colour images retain their pixels.

![Whole-design palette previews with the selected result at large and small sizes](House-colours.png)

### Save a house with its words

Open **Roll of arms → House card**. Enter a name, choose or write house words, and try Vellum or Midnight. **Save details** updates the current project. **Save to collection** also keeps an independent snapshot. **Update saved copy** replaces the snapshot for this project. To keep two versions, duplicate the project first. House words belong to the project and presentation image. They never become extra fields in the CK3 clipboard script.

![A house card with editable words and suggestions](House-card.png)

### Compare a realm

Under **Collection**, select from **My houses** and **Starter houses**. The numbers show print order. Select a house again to remove it from the sheet. Use **Clear** to start the selection over. With a single house the export uses the card layout. Two or more houses use the roll title. Choose **Editable projects ZIP** to take the individual projects with you. Extract the archive and open each .shieldsmith file in ShieldSmith.

![Six related and rival houses on midnight paper](Armorial.png)

A saved copy stays in this browser profile or desktop app. The arrow opens a working copy, and the bin removes a snapshot with an undo option. Clearing application data can erase this collection. Keep a project backup. Game and mod dependencies still apply when reopening a design. The sheet uses the current preview shape for a consistent comparison.

## What remains useful

* Add a visual glossary of terms and a guided alternative to the description box. Start with relationships the renderer already supports.
* Add search and named campaign folders to the local book if larger collections become common.
* Investigate vector export for designs composed of vector artwork. A linked game library can contain raster DDS textures, lighting and masks. A faithful vector export would require an explicit policy for those assets.
* Compare the preview against real CK3 installations and AGOT load orders. No editor comparison verifies the in-game result.
