# CorentinTh/it-tools: Generate UUID v6 and v7 (RFC 9562) in the IT Tools UUID generator

_In the author's words:_ Add UUID v6 and v7 to the UUID generator (it-tools issue #1654 'UUID v6 and v7 support for UUID generator': 'Add UUID v6 and v7 support to the uuid generator'): the version selector gains v6 and v7 (RFC 9562); v7 values embed the current Unix millisecond time and sort by creation time, also within one batch; NIL, v1, v3, v4 and v5 work exactly as before.

## What it does

**Benefit:** the IT Tools UUID generator can make **UUID v6 and v7** (RFC 9562), next to NIL, v1, v3, v4 and v5. Pick **v6** or **v7** in the *UUID version* row, set the quantity and press *Refresh*, as with the other versions.

- **v7**: the first 48 bits are the current Unix time in milliseconds, then the version (7), a 12-bit counter within the millisecond, the variant (10xx) and random bits. Values sort by creation time, also inside one batch (the counter keeps values made in the same millisecond in order).
- **v6**: the v1 timestamp (100 ns steps since 1582) written most significant first, so values sort by creation time; the clock sequence and node are random (RFC 9562 recommends this over a network address). Values made in the same millisecond count up in 100 ns steps, so a batch is in order too.
- NIL, v1, v3, v4 and v5 work exactly as before, from the same `uuid` package; no new dependency.

Answers [CorentinTh/it-tools#1654 "UUID v6 and v7 support for UUID generator"](https://github.com/CorentinTh/it-tools/issues/1654).

![After: v7 selected, ten values from the same millisecond, in order](images/v7-selected.png)

![v6 selected](images/v6-selected.png)

- **Verified on:** IT Tools **v2024.10.22-7ca5933** (commit `5732483fc24a`, the latest release), Node 22.22.1. This changes your own copy of IT Tools, not the it-tools.tech website.

**Checks** (headless Chrome against the built app, using the page the way a person does: clicking the version buttons, typing the quantity, pressing *Refresh*):

- `v6-v7-generated` (proof, fails without the mod): the version row offers v6 and v7. For each, two batches of 20: every value has the 8-4-4-4-12 layout, version nibble 6 or 7 and variant 8, 9, a or b; the embedded time (v7: Unix ms; v6: decoded Gregorian time) is within 5 seconds of now; no duplicates; each batch is in creation order (sorted text and non-decreasing time), and a refreshed batch sorts after the previous one. After a reload the chosen version is still selected and still gives valid values.
- `older-versions-unchanged` (guard): NIL gives the nil UUID; v1 and v4 give valid values of their version (v1 with the current time); v3 and v5 for four namespaces (DNS, URL, OID, X500) and fixed names give exactly the values stock v2024.10.22-7ca5933 gave (`checks/stock-controls.json`, which also match an independent RFC 4122 computation). The tool's controls (labels, buttons, fields) in every version equal stock, apart from the two new buttons.
- The app's own tests: `vitest run` on the tests near this tool (`src/utils/defaults.test.ts`, `src/composable/validation.test.ts`, and the mod's own `uuid-v6-v7.test.ts`: layout, embedded time, order of 5,000 values across and within milliseconds) pass on untouched v2024.10.22-7ca5933 (2 files, 3 tests) and with the mod (3 files, 6 tests). The whole suite (34 files, 141 tests) also passes with the mod. `vue-tsc --noEmit` and `eslint` are clean on the touched files (one warning that stock already has).

**Limits**

- Order is guaranteed for values made in one browser tab; two tabs or two devices can interleave within the same millisecond (as with any v6/v7 generator without a shared clock).
- v6 values carry millisecond precision (the browser clock); the 100 ns part is a counter.
- If more than about 2,000 v7 values were made in one millisecond, the counter borrows the next millisecond (the tool makes at most 50 at a time, so this does not happen in practice).
- The v3/v5 *Namespace* field still accepts only v1 to v5 UUIDs (unchanged stock rule), so a v6 or v7 value cannot be used as a namespace.
- No UUID v8 (it has no standard way to generate values; see the issue).

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export uuid-v6-v7 --url <its GitHub address, pinned to a commit>`)._

## What changes

- `src/tools/uuid-generator/uuid-generator.vue`
- `src/tools/uuid-generator/uuid-v6-v7.test.ts`
- `src/tools/uuid-generator/uuid-v6-v7.ts`

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/CorentinTh/it-tools.git |
| Base / mod version | v2024.10.22-7ca5933 (`5732483fc24a`) / mod `1786d64da1d9` |
| Last tested | VERIFIED on v2024.10.22-7ca5933 · darwin-arm64 · Node 22.22.1 · 2026-12-12 |
| Behavioral checks | `v6-v7-generated` (fail without the mod, pass with it); guards: `older-versions-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12: `vitest run` on the tests near the tool passes on untouched v2024.10.22-7ca5933 and with the mod, no failures added; the whole suite (34 files, 141 tests) also passes with the mod |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep uuid-v6-v7 as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update CorentinTh/it-tools or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- IT Tools is made by Corentin Thomasset and the IT Tools authors and contributors (GPL-3.0). The request is #1654 by MaartendeKruijf.
- Prior work on the same request: [CorentinTh/it-tools#1869](https://github.com/CorentinTh/it-tools/pull/1869) by a0666660 (open at the time of writing) adds v6 and v7 without a new dependency; it is the upstream path, and if it is merged this mod can be retired. [#1420](https://github.com/CorentinTh/it-tools/pull/1420) by Sebastián Trincado (Sebatt, closed) added v7 by moving to `uuid` 11. sharevb's fork of IT Tools also has v6 and v7. This mod keeps the bundled `uuid` 9 like #1869, and adds a per-millisecond counter so a batch is always in creation order.
- Upstream: [CorentinTh/it-tools](https://github.com/CorentinTh/it-tools.git), GPL-3.0; its notice: [UPSTREAM-LICENSE](UPSTREAM-LICENSE). The code change is a modification of CorentinTh/it-tools and is shared under its licence.
- This mod: ModJolt
- Independent mod, not endorsed by the CorentinTh/it-tools project. Made with ModJolt (this line may be removed; licence notices stay).
