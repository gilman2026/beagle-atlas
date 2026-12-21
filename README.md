# The Beagle Atlas

[Explore the atlas on GitHub Pages](https://gilman2026.github.io/beagle-atlas/)

An independent, noncommercial reading companion to the 1977 Folio Society edition of *A Narrative of the Voyage of H.M.S. Beagle*, selected by David Stanbury. Built with AI assistance; not affiliated with the Folio Society or Darwin Online.

**The routes are reconstructions, not recorded tracks.** Dates and positions may be approximate. [Corrections are welcome](https://github.com/gilman2026/beagle-atlas/issues), especially with a primary source and a link to the stop.

Open `index.html` in a modern browser. There is no build step. The local chart, journal, routes and illustrations work offline. Topographic detail at closer zooms and the Satellite layer request modern basemap tiles from Esri.

## GitHub Pages

Publish `index.html`, `atlas.css`, the four root JavaScript files and the entire `assets` directory together. In **Settings → Pages**, select **Deploy from a branch**, the publishing branch and **/(root)**. Before deploying a fork, obtain your own rights to use the [Esri services](https://goto.arcgis.com/termsofuse/viewsummary) or substitute a provider you can use. Public tile URLs do not grant permission. GitHub Pages serves the site; detailed chart and satellite views send tile requests to Esri. No location permission or atlas analytics are used.

Examples of shareable links relative to the Pages URL:

- `#world/devonport` — the full voyage
- `#chapter-8/basalt` — Basalt Glen on the Santa Cruz
- `#chapter-14/waimate` — Darwin’s walk inland in New Zealand

## Reading the map

Double-click, pinch, scroll or use the zoom buttons. Shift + double-click zooms out. The fit button resets the extent. Leaflet supports zoom to level 22 here; levels above native imagery resolution enlarge existing tiles rather than revealing new detail. Coverage varies by provider and place.

The **54-stop world tour** groups related landings, expeditions and return calls. Expand **Along the way** for the individual journal entries. Search and the chapters still reach the finer detail. **Play** allows reading time at each destination, previews the next stop, then frames and traces the passage. The ring around Pause shows progress through the current phase. Reading, dragging the map or opening an image pauses the tour. Reduced-motion mode steps between stories without animating travel.

Use the **world clock** slider for daily positions. It estimates progress by distance along generalized sailing passages, holding near ports during stays. Guided playback compresses those holds. The clock preserves a marker even on the skipped log date of 16 November 1835. Passage shapes use selected positions from [Darwin Online A575](https://darwin-online.org.uk/content/contentblock?basepage=1&itemID=A575&viewtype=text), not every survey turn. The plotted position is not a daily log fix. Some dates are approximate reading cues.

The bold route connects the previous stop to the current one, including intermediate passages. Arrows indicate travel direction. Select **This leg only** to isolate and frame the route. Click a green excursion line to open a stop. Click a selected pin for **Learn more** and links to repeat visits. City pins locate places, not exact berths; the sailing line can end offshore. Mileage is an estimate in statute miles along the reconstructed passage, not logged distance.

The image viewer shows your position in the album. Choose a thumbnail or use the side arrows or keyboard arrow keys. Credits include dates where known; a survey or publication date may differ from the date of the visit.

Open any image to magnify it up to 16× with the buttons, wheel, pinch or double-click. Drag to pan and choose Fit to reset. Each journal album includes a scanned historic chart or map. Some are regional atlas sheets rather than individual harbor plans. The main map alone has the modern Chart and Satellite controls. Use **Gallery** for the complete archive. The 5,897 × 3,870 [Magellan survey](https://archive.org/details/dr_the-strait-of-magalhaens-commonly-called-magellan--surveyed-by-the-officer-11940000) is a separate scan from the small book plate. Modern photographs include individual author, source and Creative Commons license links; some show the surrounding region rather than an exact site.

**Chapter sliders** move between mapped landmarks, not equal calendar intervals. Next and Previous also include unlocated journal entries. The introduction, background chapter and postscript have no continuous route or slider. The map distinguishes the expedition from other people’s journeys, including the Challenger survivors in chapter 11. Chapter 8 keeps the Beagle at the estuary and follows the open boats upriver and back. All dotted paths are illustrative; do not use them for navigation.

## License and image reuse

The [MIT license](LICENSE) covers the original atlas software and documentation, **not** third-party images, scans, maps, data, quotations, software or services. Do not apply MIT to the whole archive.

- Open any image for its credit, rights label and source. `chapters.js` lists the title, maker, description, Commons filename and applicable Creative Commons license for each plate; `atlas.js` links the remaining sources. For reuse, preserve credits and source and license links, note changes, and follow any ShareAlike and NonCommercial terms. Photos may be resized for display; the Bay of Islands photograph retains the photographer’s name but omits a contact address from its metadata.
- The 19 numbered plates are from the University of Toronto’s [FitzRoy, Narrative, vol. II (1839)](https://archive.org/details/narrativeofsurve02fitz). The three fossil images are from the Natural History Museum Library, London’s [Owen, Fossil Mammalia (1840)](https://archive.org/details/NHM_UK_L_3967751001). These public-domain plates were rendered from the libraries’ scans and rotated or cropped as needed. Darwin Online links are for reference, not the source of the bundled scans.
- `assets/magellan.jpg`: David Rumsey Map Collection, David Rumsey Map Center, Stanford University Libraries, 11940.000. [Source and rights](https://archive.org/details/dr_the-strait-of-magalhaens-commonly-called-magellan--surveyed-by-the-officer-11940000) · [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Reduced and converted to JPEG.

## Data and credits

`assets/sailing.js` and the coastal inset SVGs are already built. To regenerate, download [Natural Earth 1:10m land GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson) for the insets and extract `gshhs_f.b` from [GSHHG 2.3.7](https://www.soest.hawaii.edu/pwessel/gshhg/gshhg-bin-2.3.7.zip) for routing. Run `node routes.cjs ne_10m_land.geojson gshhs_f.b` from the site root. The generator offsets inland pins to water, routes around shoreline intersections, rounds turns where clear, and checks the resulting segments. This is a visual reconstruction, not a navigable course. The coastline omits small features and can differ from imagery at close zoom. The Santa Cruz river and overland excursions use separate geometry.

- `voyage.js`: base journal and source links. `chapters.js`: edition index, documented stays and illustration credits. `journeys.js`: additional excursions, route geometry, dates and confidence rules. `atlas.js`: map, timeline, search, journal and gallery.
- `assets/ship-fixes.js`: at-sea date and coordinate pairs attributed to FitzRoy in A575, converted from degrees and minutes. `assets/coastlines.js`: public-domain [Natural Earth](https://www.naturalearthdata.com/) land polygons at 1:110m and 1:50m, with a 1:10m regional extract. Santa Cruz uses generalized Natural Earth river bends and [survey landmarks](https://whalesite.org/RV/TIERRA/MAPS/STACRUZ.htm); the reconstructed line does not follow every modern channel.
- The gallery links to [FitzRoy’s 1839 illustrated Narrative](https://darwin-online.org.uk/content/contentblock?basepage=1&itemID=F10.2&viewtype=text), the [Challenger wreck diary](https://archive.org/details/diaryofwreckofh00roth), and Wikimedia Commons. Contextual artwork is not evidence of a particular landing or campsite.
- [Leaflet 1.9.4](https://leafletjs.com/) is bundled under its BSD-2-Clause license in `assets/leaflet-LICENSE.txt`. Modern topographic and satellite tiles come from Esri World Topographic Map and World Imagery. No remote tile cache is distributed.
