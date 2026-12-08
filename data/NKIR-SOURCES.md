# NKIR data and sources

- Map geography: supplied Claude preview `data/japan.geojson`, geoBoundaries Japan ADM1 (47 prefectures). Source attribution: geoBoundaries, https://www.geoboundaries.org/ and Runfola et al. (2020), https://doi.org/10.1371/journal.pone.0231866. Open boundary data licensed CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Original release version was not included in the supplied file. Local copy simplified at 0.035 degrees, rounded to 0.001 degrees, very small island polygons omitted; not for navigation or official boundary determinations. 194 polygon rings / 2,575 points retained. The national map and approximate coverage are for fictional visualisation.
- Canonical reference: existing `data/archive.json` and `data/world.json` at production commit 079bbd66b0981a3c18e61751f7e9c1b3c764d732. All 30 specimen archive IDs have a unique link; original year, location, fortitude, morphology, summary, casualties and core-derived series preserved. 1908 is historical evidence, excluded from confirmed incident counts.
- The register consists of 240 entries, including 239 closed incidents and one evidence record. Three independent sample incidents from Claude's ZIP and the Stilljaw example are incorporated. Newly authored records and retrospective values are fictional world-building additions, not actual Japanese incident data. Costs use comparable fictional 2038 yen; no real inflation conversion is asserted. Incomplete fields remain null. Historical location uncertainty is preserved; nine entries have no map coordinate (including the evidence record). New ordinary case coordinates were checked against the simplified prefectural polygons; offshore entries lie outside those polygons.
- Base names and areas follow canonical world data. Positions are proposed representative locators, not exact approved military installation sites. Coverage circles are illustrative, not jurisdiction borders.
- No external map service, telemetry or paid API. The supplied preview's local SVG architecture has been extended with Canvas density, combined filters, statistics, full reports and collision-aware labels. Boundary asset size reduced from 53,521,183 bytes to ~50 KB.

Modern archive-linked incidents with known direct damage now also have explicitly identified supplementary recovery/indirect-loss estimates. Modern positive displacement entries include fictional year-end 2037 rehousing estimates where applicable. Initial reopening dates for new day-dated records are documented separately from full reconstruction. Approximate canonical locators were checked against prefectural polygons. These additions do not modify the R&D source records.


156 crowded fictional incident positions were spread out (archive-linked records unchanged; prefecture and land/sea status preserved against japan.geojson).

Urban areas: Natural Earth 1:10m (public domain), clipped to Japan as japan-urban.json.

Terrain: Natural Earth I with Shaded Relief, Water and Drainages (public domain), cropped to 120-154E, 20-46N as japan-terrain.webp.
