# CAPS master lookup: nominal bolt lengths

In MESC-first, open **Standard Boltsets**, **Coated Boltsets**, or **All families**, then **Master lookup: nominal bolt lengths**. Download the CSV template, enter values from the qualified reference, import, and inspect the preview. Save and activate for the current Word file only after review. The saved table is browser-local; loading another document turns activation off. Saving a CSV replaces the browser master; keep the original CSV as your reusable copy. Nothing is uploaded or bundled.

Required fields: `class_number,revision,family,assembly_title,pipe_dn,mesc,bolt_count,bolt_diameter_in,bolt_length_mm,nominal_length_in,source_reference`. Family is `standard` or `coated`. Keep MESC as ten-digit text, including any leading zero. Nominal inches accept whole numbers or supported engineering fractions (for example, `19 3/4`). The reference should identify the source revision and row. One row per class/revision/family/title/DN/MESC identity; duplicates, malformed rows and invalid values reject the whole import.

The resolver checks bolt count, diameter and mm length against Word. It fills only column Y. No nearest, unit-division, or built-in fallback is used for a missing/conflicting row while the master is active; the column stays blank and the existing audit reports that fact. Existing explicitly selected manual values or left-blank choices retain priority, and their audit trail remains distinct. The imported master does not apply to instrument-use rows. The audit records the matched lookup identity, CSV record and supplied source reference. This does not change component codes or infer class settings.

## Bolt variant codes

Open **Master lookup: bolt variant codes** in the same MESC-first view. Its separate CSV has
`class_number,revision,family,assembly_title,word_studbolt_code,caps_variant_code,source_reference`.
It replaces repeated manual code entry for ordinary Standard and Coated rows only. Save and activate explicitly; it does not activate the nominal length master. A code is usable only for the exact class/revision/family/Word assembly and a unique matching Word definition from the source. The imported CAPS code fills column H; column G retains the actual Word definition short name. The row audit identifies both the Word definition and the master CSV record. Missing matches and conflicts with manually entered codes stay held. Compact-layout boltsets and instrument-use cases still use their existing explicit setup. The saved CSV never changes MESC, quantities, dimensions, or source material.

## Instrument boltsets

In MESC-first **Standard Boltsets** or **Coated Boltsets**, use **Master lookup: instrument boltsets**. One CSV can hold both families; each subtab shows its own rows. The CSV template includes class and revision, family, pipe DN and MESC, Word/CAPS codes, quantity per assembly, all bolt dimensions, material, disposition, exact Word assembly headings, and a reference. Separate multiple exact headings using `|`.

Use `reference-only` for workbook entries not supported by the current Word source. They remain visible, never populate CAPS, and cannot create a counterpart in a different family. An `approved` Standard reference must match the entire set of Word headings for that DN and MESC, the same per-assembly bolt count, one exact Word material definition, and consistent Word MESC dimensions. It produces one catalogue row and preserves every use, location and count in the audit. Do not add assembly counts together. The existing manual flow remains available when the master is off. Coated instrument references are reference-only until source matching for that family is supported.

## Review a table prefilled from the loaded Word document

In MESC-first, expand a master lookup and then **Review Word-prefilled table**.
The table uses the current Word document and selected source tables, across
ordinary Standard and Coated assemblies. Literal Word dimensions and identity
remain locked; unknown output fields stay blank unless there is a matching
reference. Compact bolt variant codes still use their existing dedicated controls; nominal lengths use the same exact Word dimensions.
Unsupported or duplicate positions do not become lookup rows.

Nominal references may be loaded from a CSV with the exact headers
`Bolt length (mm),Bolt length (in)`. Values are literal nominal pairs, not
unit conversions. Choose **Keep reference pairs in this browser** to use the
same pair file as suggestions on later Word files, without making it an active
master. Separately, **Use this CSV as draft reference** or **Use saved lookup as
draft reference** uses the current master layout and the exact class/revision
and scope. A mismatching physical nominal record is not used; disagreeing
references leave the value blank. Explicit edits remain labelled and invalidate
prior review. There is no bundled user catalogue or silent cross-revision fallback.

**Review completed draft rows** shows what is ready versus omitted. Only
**Apply reviewed rows to this Word file** changes the active lookup for that
file. It does not replace a saved CSV. Existing normal import/save controls
remain separate. Instrument rows start reference-only. Approved Standard
instrument rows still require the existing verified match to all Word uses,
per-use quantity, dimensions, material, and heading scope; Coated entitlement
does not change.

Verified on the original 13421 Rev N in installed Windows Chrome: 116 nominal
rows, ten assembly variants, and one instrument group spanning two Word uses.
Before Apply, 670 rows ready; after the reviewed ordinary lookups, 786, with the
reference-only instrument still held. Tested the deliberate local reference
reuse when opening the distinct 13421T0 Rev L Word and verified that previously
staged Rev N variant codes did not transfer. User data remains private.

A later two-column reference CSV selection supersedes any read still in progress. An invalid latest selection leaves the previous valid reference staged and says so. If the Word file or lookup panel changed while a reference file was reading, the old completion cannot change the active draft. The reference still requires explicit review and apply.
