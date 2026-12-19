# Aircraft data

| File | Holds |
|---|---|
| `aircraft.yaml` | one entry per aircraft: registration, links, Pate, weighing, `dataType`, and optionally `colours` (flight plan item 19 A/) and `equipment` (flight plan item 10: `codes`, `surveillance`, `pbn`) |
| `types/<dataType>.yaml` | `icao` (the ICAO Doc 8643 type designator, used in the distress call), optionally `serviceCeilingFt` and `glideRatio` from the flight manual, and the figures: `loading`, `graphs` or `distances`, `cruise` or `cruiseTable`, `speeds` |
| `shared.yaml` | figures that several types use: `*name` takes the block as it is, `<<: *name` takes it and lets the type add or replace values |
| `chart-axes.yaml` | the axes shared by all graphs |

A second person checks every change against the source document.

`npm run build:data` checks every file against its schema (`scripts/*-schema.ts`) and stops at the first
error; the checks on every pull request run it too. While editing, VS Code with the YAML extension
(suggested when the folder is opened) checks `aircraft.yaml` as you type, from `aircraft.schema.json`,
which `npm run build:data` writes. Flight plan codes are checked against ICAO Doc 4444: item 10a and 10b
letters, item 18 PBN/, and R only together with PBN/.

## Sources and how to read the figures

### loading: mass and balance

```text
Loading data for mass and balance. Datum: wing leading edge.
Sources: flight manual sections 2 and 6. A second person checks every change.
Empty mass and its arm come from aircraft.yaml.
```

### graphs: take-off and landing, read from drawings

```text
Take-off and landing distances in metres, read from the graphs in section 5 of the flight
manuals (the curves are drawn as vectors in the PDFs; read on 2026-12-13).
Paved, level, dry runway; speeds and configuration as in the manual.

The four steps of a graph, left to right. Every row is one line of the graph.
  byPressureAltitude: rows 0, 2000, 4000, 6000, 8000 ft; values at tempsC, at 750 kg, no wind
  byMass:             guide lines; values at massesKg
  headwind, tailwind: guide lines; values at headwindKt / tailwindKt
  rollAndDistance:    guide lines; [ground roll, distance over 15 m]
```

### distances: take-off and landing, from tables

```text
Take-off and landing distances where the flight manual gives tables or figures (the Aquilas,
read from graphs, are under graphs). Values as printed, in the manual's unit.
Supplements in percent: of 'roll' lengthens the total by the same metres, 'all' scales both.
```

### cruise: the Aquilas

```text
Cruise, climb, descent and fuel of the Aquilas, from section 5 of the flight manuals (read on
2026-12-13). Page numbers are the ones printed in the manuals. A second person checks every change.
  a210:  Flughandbuch AT01, FM-AT01-1010-100, rev. B.25
  a211:  Flughandbuch AT01-100C, FM-AT01-1010-103, rev. A09
  a211i: POH AT01-300A, FM-AT01-1010-107, issue A.01
Tables are copied. Graph values are read from the drawings; the true airspeed, density altitude,
climb and descent graphs are the same in all three manuals and are therefore entered once.
```

### cruiseTable: cruise from plain tables

```text
Cruise and climb of the aircraft whose manuals give plain tables or a few fixed settings,
read on 2026-12-13. The SR20 tables were extracted from the manuals' text by script.
The DR400 rows are those of supplement E-614 (kind: map), typed from the scan on 2026-12-14; its
take-off distances are under distances.
A second person checks every change.
```

### speeds: pattern and reference speeds

```text
Speeds in kt from the flight school's pattern sheets ("Platzrunde (Standard)"), read on
2026-12-13. Stall and flap speeds were checked against the flight manuals; where they differ,
the manual counts. A second person checks every change.
Power: manifold pressure and RPM per phase. The Aquila sheet gives propeller RPM, with its own
take-off values for D-EQBK (and so D-EUKS). The A211i shows engine RPM: converted with the gear
ratio 2.43. Its take-off RPM come from its own manual, not from the sheet. Its speeds are the same as the other Aquilas'.
stall: stall speeds by flap setting at 0, 30, 45 and 60 degrees of bank, as the flight manual prints
them (IAS, maximum mass, idle). null where it prints none: the app then shows straight speed x the
square root of the load factor, marked with *. Never enter a calculated figure here.
```
