# Flood-area outlines: a trial (November 30th 2026)

John asked what placing flood alerts by their flood area's outline, rather than by the gauge nearest
its middle, would involve, and agreed a short trial. Nothing on the site changed.

**How:** each flood area's outline from the EA (`/id/floodAreas/{id}/polygon`, WGS84), turned into
British National Grid with proj4, sampled every 250 m; each sample point's county, council area and
constituency found with the site's own Boundary-Line code (`areas.ts`, `councils.ts`,
`constituencies.ts`). `trial.ts` here (run from a folder with `proj4` installed:
`node trial.ts <Boundary-Line folder> <outlines folder> <data folder>`). 31 alerts and warnings in
22 seconds. The outlines are flood-prone land along rivers, so the shares are shares of that land.

**Tonight's 31 (9.10pm):** 25 lie wholly in the county the nearest gauge gives. Six cross a boundary:
Lower River Lune and Conder (Lancashire 87%, North Yorkshire 13%), Mid Bristol Avon (Wiltshire 96%,
Somerset 4%), River Axe area (Devon 85%, Dorset 7%, Somerset 7%), Upper Bristol Avon (Wiltshire 97%,
Gloucestershire 3%), Upper River Tamar (Cornwall 56%, Devon 44%: the nearest gauge says Devon) and
South East Somerset Rivers, Upper Reaches (Somerset 55%, Dorset 45%: the nearest gauge says Dorset).

**Five areas near Guildford, Aylesbury and Hook (not in force; to test):** Upper River Wey: Surrey
85%, Hampshire 15%, West Sussex 1% (the nearest gauge says Hampshire). River Thame, Horsenden Stream
and Chalgrove Brook: Buckinghamshire 51%, Oxfordshire 43%, Hertfordshire 6%; 94% in Central Southern
England and 43% in Berks, N Hants, S Oxon (the nearest gauge puts it in Buckinghamshire only, so not
in Berks, N Hants, S Oxon at all). River Ouzel: Buckinghamshire 61%, Bedfordshire 39%, but only 28% in
Central Southern England (the nearest gauge says Bedfordshire, so not in it). Tillingbourne and River
Whitewater and River Hart: one county each, as now.

**Limits:** areas smaller than the 250 m grid (Keswick Campsite) need a finer grid or their middle;
the conversion to the grid is good to a few metres; slivers would need a minimum share.

## Part 2: real overlap or drawing mismatch? (same evening)

John: an alert goes under its main county, with "Also stretches into …" for others, so county counts add
up; and whether to mention an alert in a combined area at all is about how much of it is really inside.
`trial2.ts` samples every 100 m (one hectare a point) and measures how far each other county's share
reaches beyond the border; `maps.png` shows four. The slivers (a riverbank drawn slightly differently by
the EA and OS) have no land more than 200 m in: Upper River Wey into West Sussex (8 ha, all within 68 m),
River Whitewater and River Hart into Berkshire (6 ha), Rivers Kent and Bela into Lancashire (2 ha), Severn
Vyrnwy confluence into Wales (1 ha), Lower River Lune into Cumbria (10 ha, 2 ha more than 200 m in). The
real ones have 7 ha or more beyond 200 m, even when small: West Dorset into Devon (7 ha, at Uplyme on the
Lim), Rivers Otter and Sid into Somerset (10 ha), Upper Bristol Avon into Gloucestershire (104 ha).
Suggested rule: another county (or a combined area) counts when at least 5 hectares of the flood area's
land lies more than 200 m inside it.

## Part 3: which gauges lie inside each flood area (December 1st 2026)

John asked whether an alert or warning could be linked to gauges: those inside its flood area, and
inside the area being viewed. `gauges-in.mjs` (same folder, run where `proj4` is installed:
`node gauges-in.mjs <outlines folder> <data folder>`) tests every gauge against each outline. For
last night's 31: **every one has at least one gauge inside**. The two warnings (small areas) have one
each (Keswick Campsite; Grasmere Broadgate Meadow); the alerts have 1 to 18 (Rivers Otter and Sid 18,
Upper Bristol Avon 17, River Teign area 16, West Dorset 15). A few gauges sit just outside an outline's
edge (2 to 24 m: Burrow Beck, Kendal Buttery Well Road, Ottery Kennaway Road), so a 50 m margin would
take them in. Being inside an area doesn't mean a gauge triggered the alert; the EA doesn't say which
gauges it used.
