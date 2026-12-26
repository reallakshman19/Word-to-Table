# CAPS boltset mapping and nominal lengths

In **DOCX to CAPS → MESC-first → Standard Boltsets or Coated Boltsets**, the
**Boltset mapping · editable table** is directly above **Re-extract CAPS data**.
It has two groups in one table:

- **K / H:** Word assembly headings (read-only) and editable CAPS short names.
- **X / Y:** Word lengths in mm (read-only) and editable nominal inches. One
  nominal row is shown per distinct Word length used in the selected view.

Known exact class/revision mappings load automatically from `prototype/data/caps-bolt-mappings.json`. Generic code options are suggestions only; an unselected option stays blank.
Nominal inches are literal lookup pairs, not mm divided by 25.4. You do not need
to upload, activate or approve a nominal-length CSV. When needed, type a whole
number or a supported fraction such as `19 3/4`. One click on **Re-extract CAPS
data** applies edits to the preview and CSV and saves them in this browser for
the same class and revision. An empty value leaves Y unresolved. If H is also unmapped, the valid physical row can be downloaded with both blanks; otherwise the existing nominal-length qualification still applies. An
invalid edit is highlighted and does not replace the last valid value. Nominal edits affect Y
only and are shared wherever that Word mm length occurs in the class revision.
K, G, X, quantity, and material still come from Word.

A physically valid ordinary boltset with no selected CAPS H code is now **Incomplete (downloadable)**, not Held. Its normal 30-column CSV row has blank H, and any unqualified Word G, J, AC or nominal Y stays blank. The audit identifies the exact unresolved fields, source cells, and incomplete CSV record. A generic option is never applied by Re-extract unless selected. The download is labeled `-incomplete.csv`; actual CAPS importer acceptance of blanks is unverified. Duplicate physical identities, invalid dimensions, missing class settings, conflicting evidence and unsupported instrument rows remain held. Compact-layout and optional instrument controls stay separate.

## Instrument boltsets

In MESC-first **Standard Boltsets** or **Coated Boltsets**, open **Optional: instrument assemblies → Master lookup: instrument boltsets**. One CSV can hold both families; each subtab shows its own rows. The CSV template includes class and revision, family, pipe DN and MESC, Word/CAPS codes, quantity per assembly, all bolt dimensions, material, disposition, exact Word assembly headings, and a reference. Separate multiple exact headings using `|`.

Use `reference-only` for workbook entries not supported by the current Word source. They remain visible, never populate CAPS, and cannot create a counterpart in a different family. An `approved` Standard reference must match the entire set of Word headings for that DN and MESC, the same per-assembly bolt count, one exact Word material definition, and consistent Word MESC dimensions. It produces one catalogue row and preserves every use, location and count in the audit. Do not add assembly counts together. The existing manual flow remains available when the master is off. Coated instrument references are reference-only until source matching for that family is supported.
