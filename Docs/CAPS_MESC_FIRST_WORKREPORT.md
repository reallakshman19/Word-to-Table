# CAPS: MESC-first parallel path

The Word MESC table decides which component occurrences exist. First read the nonblank MESC position and its Word DN header; then match the exact position, identifier and size to the qualified result from the earlier selected family definition/schedule tables. Values remain traceable to their Word fields. A blank or not-applicable MESC does not create a CAPS row and a missing schedule is not invented. MESC stays text, including leading zeros.

This is a separate entry point under **Docx to CAPS conversion → MESC-first (parallel)**. Load and convert the Word document once, then select a family. It uses the existing selections, class inputs and normal export policy without modifying them. The original family converter remains usable. Search only filters preview; export always states whether the selected family is partial. The audit binds Word/HTML hashes, the settings used, the row/field sources and the downloaded CSV digest. Reference XLSX never supplies mapping values here.

## B01 scope and evidence

- Wide Word matrices: Pipe, Flanges, Fittings, Valves, and Miscellaneous. Keep a physical occurrence key (family, table, row, column and DN), not a one-row-per-MESC key. If two selected positions have the same MESC/DN, keep both in review and export neither until an unambiguous rule is supported. Retain unsupported alphanumeric valve identifiers as held rows.
- No loose fallback across definition sections and no inferred data from the workbook. Only previously qualified rows with matching stem, suffix and DN evidence can be exported via the existing 30-column serializer.
- Original R5 XML: 13 Pipe and 56 Flange MESC positions. Table 15 row 2 col 3 has `7430030181` at DN15; blank Pipe DN20 has no MESC row. Separate exact-input test covers a populated MESC with a blank required schedule: size remains available for review, but no ordinary export row is created. Local logic tests cover ambiguity, duplicates, source scopes, leading zeros and preserved CSV fields; a Chrome regression of the real R5 route is included.
- This change has not been merged, deployed or accepted on the owner's Windows Chrome.

## B02: Reducing fittings and boltset uses

- Reducing: MESC plus the component, run DN and branch DN, linked back to the physical cell. A fixed pair may export only with the existing qualified schedule and other fields. A true run range remains a held inventory entry in this lane, even if expansion was enabled in the original converter; the original reviewed expansion workflow is unchanged.
- Coated and Standard Boltsets: MESC plus the exact Word assembly title and Pipe DN, linked to the count and physical dimensions. No default nominal inch length and no collapsing different assembly titles with the same MESC and Pipe DN. Grouped instrument-assembly items are visible but held for their separate existing review. No conversion of the Pipe DN to Size 1.
- Actual R5 controls: Table 21 `7630662351` is run DN80 × branch DN50; Table 24 `7680310381` states a run range DN80–200 with branch DN15; Tables 26, 27 and 35 share `8138662741` at Pipe DN50 but have different assembly titles. The full Word pipeline in a local DOM harness matched the original qualified CAPS row cells for the first five families (208 ready out of 217 occurrences). This is not Windows Chrome acceptance.
- First Chrome run loaded and converted R5, then stopped because the test skipped the real Pipe source setup screen before attempting precision entry. The browser test now follows the correct UI and separately checks the R5 reducer and repeated boltset uses. Updated CI must be checked before claiming the browser journey passed.

## B03: Thermowells, instrument boltsets and lap-joint flanges

- Thermowell candidates use the Word MESC, nominal DN, and exact stem length. A different length cannot borrow another short code. Existing explicit short-code review rules still apply.
- Instrument boltsets use the original assembly occurrence, pipe DN, quantity and literal MESC. The reverse lane accepts only a single unambiguous assembly with the existing referenced instrument confirmation, the matching Word heading DN, and traceable count. Matching dimensions from another use are not automatically copied. If the existing mapper groups multiple assembly uses, the reverse lane retains each source occurrence and holds the group instead of exporting it as one.
- Lap-joint flanges use the original assembly occurrence and an explicit flange DN on its row or the exact Word heading DN after the existing explicit heading confirmation. Unconfirmed or unrelated sizes, repeated uses that lacked separate approved mappings, and mismatched class revisions are not exported.
- R5 original XML: Table 23 has six DN50 thermowell MESC rows, including `7683378211` at 230 mm and `7683378231` at 305 mm (no length-specific short code in Table 12). Tables 39 and 40 each contain instrument boltset `8138662761` and lap-joint flange `7662202181`; both original occurrences remain identifiable rather than collapsing into one export row.
- Focused logic tests cover exact and held cases of all three additions. GitHub-hosted Chrome already passed the earlier B02 R5 reducer, boltset and Pipe download path. This batch adds browser checks for the thermowell and duplicate assembly controls. That rerun is not acceptance on the owner's Windows Chrome.

## Next batches

1. Add cross-family consolidated review/export with explicit held, excluded and conflict counts. Compare 11502 and R5 separately against independent frozen workbook evidence; never fill from comparison.
2. Add bounded reducing-range expansion only if its existing explicit, source-backed qualification can be respected here; continue holding unqualified ranges.
3. Reopen a versioned conversion receipt and verify scope, source revision and download hashes stay associated with the same job.

## B04: one consolidated CAPS download

The All families tab reviews the current Word file, class and revision, family selections,
explicit settings and field evidence together. No workbook data is used for population.
The summary shows qualified rows, holds, deliberate exclusions and source-scope issues per
family. Searching changes the on-screen review, not the download.

Consolidation uses the existing type-aware CAPS receiving identity plus class and revision.
Different legitimate boltset uses stay separate. If multiple physical occurrences target the
same output identity, every candidate remains visible; none is silently merged or emitted.
Explicitly excluded occurrences remain audit-only. The partial label means source issues or
held rows, not merely that the operator selected a smaller scope.

The audit connects each planned CSV record (record 1 is the header) to its Word cell,
matched definition and field-level evidence. The receipt is unbound before download; after
download it records the exact CSV file name, row count and SHA-256. Reopening the view or
changing the source requires a fresh review rather than reusing a stale result.

Local checks covered actual record positions, holds, explicit exclusions, and collisions
across family tabs. The real R5 Chrome suite also checks the combined download and compares
its SHA-256 against the receipt. No claim of a passing browser run before Actions completes.

## B05: Optional run-range expansion

- The reverse workspace can opt in to the existing reducing mapper’s selected Word DN series. The option starts off for each source and is independent of the original converter. It applies to the reducing family in either the single-family or consolidated view.
- Each expanded child retains the same physical MESC cell and branch DN, records both range endpoints and the exact schedule DN cell, and must pass the existing component/schedule checks. Missing endpoints, ambiguous DN locations and duplicate receiving identities do not silently export. The batch receipt also records the expanded identities.
- Verification: Node cases cover missing endpoints, a sparse DN series, duplicated schedule DN, identity collision, and no false exclusions in the consolidated view. Browser replay checks the opt-in and includes source links. An independent private component-and-size key comparison checks coverage without feeding a reference workbook into the mapper.

## B06: Weld-in insert and reducing wall thickness

- Recognize the exact legacy CIAOB / WELD-IN CON. INS. BW definition. Each explicit run/branch MESC still needs a unique Word definition and unique Word schedule entries; no sizes or schedules come from a workbook.
- In the legacy reducing schedule dialect, a positive decimal thickness is retained in mm and converted to inches at 0.001 in resolution using exact decimal rounding. Integer and suffixed schedule designations remain identical in both columns. The audit points to the Word cell and distinguishes derived inches from a copied source value. Other schedule dialects and families are unchanged.
- Regression tests distinguish 8.7 mm → 0.343 in, 6.35 mm → 0.250 in, and the unchanged labels 10 and 10S. A nonmatching description cannot inherit the CIAOB rule. The private browser check replays both off/on modes and compares contextual identities to a separate reference; a rounded historical reference is not substituted for the current Word value.

## B07: Pipe audit and decimal wall thickness

The legacy Pipe family now uses the same typed wall-field rule as Reducing Fittings. Plain decimal Word wall thickness is retained in mm and independently converted for the inch field; a schedule designation remains unchanged. The split-pipe dialect and all other families are unchanged. Private browser verification compares actual Pipe downloads before/after, with revision and optional header-marked columns reported separately.

## B08: Flanges audit and decimal wall thickness

Legacy schedule-driven flanges reuse the typed wall rule already used for Pipe and Reducing Fittings. Weld-neck numeric values retain the Word mm value and derive inches; blind flanges and other schedule-exempt components still leave these fields blank. Split-flange schedules and lap-joint routing are not changed by this conversion fix.

## B09: Reviewed Lap Joint catalogue grouping

Repeated assembly uses remain separate and held in MESC-first until the reviewer confirms the common Word heading DN and explicitly chooses one catalogue row. The approval is bound to the actual group identity and all source cells; conflicting, missing, or changed evidence cannot reuse it. The resulting CSV row retains both assembly/MESC references and individual quantities in the audit without summing or exporting an assembly quantity. No catalogue grouping rule is hardcoded to a particular class or identifier.

## B10: Fittings audit and decimal wall thickness

Legacy scheduled Fittings reuse the existing metric/inch wall rule. Schedule-exempt socket-weld rows stay blank and the split-fitting dialect is unchanged. The regression distinguishes schedule-required butt-weld rows from exempt socket-weld rows. The private browser benchmark verifies all fitting identities and compares required fields separately from optional metadata and revision.

## B11: Miscellaneous gasket schedule applicability

Recognize the documented legacy camprofile gasket description as schedule-exempt. The four wall fields stay empty; no sizes, materials or values are inferred from a reference. The known butt-weld strainer schedule rule and unknown description handling remain unchanged. A same-MESC size disagreement across revisions is reported, not overwritten.

### B12 — Flanged Thermowell identity (13421 Rev N)

- The MESC-first basis formerly held both occurrences when MESC, DN and stem length were identical, even if the selected Word tables explicitly mapped them to different short codes. The general catalogue and specific definitions are separate: TWND/TWNS for 230 mm and TWND/TWNL for 255 mm. They share physical specifications but are distinct receiving CAPS identities.
- Preserve the exact MESC cell, title/DN and stem length. Split a repeated specification only when every physical candidate has one exact qualified mapping and all have distinct short codes backed by their own Word definition. A title change alone, an input alias, an unresolved/ambiguous mapping or a repeated short code is not sufficient. Other families and the standalone top-down mapper are unchanged.
- Real 13421 desktop cloud-browser export: 6 ready / 4 held to 10 ready / 0 held. Six existing rows byte-equivalent by CSV-cell comparison; four recovered; all 250 required cells match Rev M; Rev N output retained. CSV SHA-256: `7ff1f78980b8d7d62a14b1a9771c043dc48da8dad86568f0685c6973d4dd5e5c`. Private inputs and downloads are not committed.
- Local tests cover distinct Word codes, same-code collisions across titles, duplicate rows, missing and conflicting definitions, single-table scope, exact MESC facts and combined output parity.

### B13 — MESC-first one-screen export

- After Word conversion, the primary Continue button opens MESC-first. Advanced exposes the existing classic HTML → CAPS workflow; the classic batch has its own explicit label and still uses its existing executor.
- The loaded class and revision, Word allowance, explicit inch precision, and run-range opt-in are displayed above the preview. Ready/held totals and the CSV/audit actions sit before the row table. Inch precision remains class-wide, opt-in and reset on a new Word source. Expanding from Word DN remains opt-in. Changing either invalidates an existing consolidated preview.
- No layout or engineering semantics changed in the CSV writer or mapper. The 91502 Rev M browser flow selected two decimals on MESC-first, showed 3 mm → 0.12 in, produced 405 ready / 0 held, and returned byte-identical CSV SHA-256 `4be5a85a153419db97fae22d916c7222d5b60bbabdafb9f5284655f1e4f1f914`. Unsetting precision blocks export as before; opening a new source resets both choices. R5 browser regression covers the new entry point, explicit precision, Advanced routing and combined audit. Private Word files are not committed.
### B14 - Socket-welded plug bossets

The original Word tables were preserved but the mapper excluded the Alternative Miscellaneous section. The draft recognizes the exact socket-welded material/piping heading pair and the plug-bosset component definition in that source scope. It joins six-digit stems and four-digit suffixes from the same row, takes DN from the matrix, carries the Word short name and material, and leaves inapplicable schedule fields empty. It does not use the workbook to fill fields or admit other alternative components. Invalid IDs and missing or conflicting definitions stay held.

Installed Windows Chrome, original 91502 Rev M Word and workbook: 37 to 42 exportable rows; 42 exact identities and 1,092 matching required cells. The five new rows retain table, DN, stem and suffix references. All 37 previous CSV rows are unchanged. CSV SHA-256: c98a2cac6953e07669545954cdbbb684f424a14fb894b195254d5ecffaea24fc. Private source files and exports are not committed.

### B15 - Classic scope and consolidated instrument evidence

Classic family, preview, batch and audit paths exclude MESC-first CSV masters. The
Classic built-in nominal checkbox and manual decisions still apply. Activating or
removing a reverse-workflow master no longer invalidates Classic results.

The consolidated receipt binds every source use of an approved grouped instrument
boltset to one CSV record. Source positions represented by the grouping are not
reported as excluded. The master provenance and per-use quantities are retained;
genuinely unselected source rows and reference-only records still do not export.

Installed Windows Chrome verified Classic before and after activating the three
reverse masters, retained the reverse results on return, and confirmed saved masters
stay inactive when a Word source is opened in a fresh session. The private combined
download matched all 24,024 required cells on 924 of 930 reference rows. Six
instrument references lacked qualifying Word evidence and were not exported.
Unit coverage exercises the grouped receipt and genuinely excluded control rows.
Private source documents, lookup CSVs and outputs were not committed.

### Rev L-style Word schedule applicability (draft)

The ordinary three-family schedule gate can recognize a bounded list of exact
Word code + description pairs. It does not infer schedule rules from a word
fragment, borrow dimensions from a workbook, or use class/filename flags.
Welding neck, BW fittings, orifice flange sets and the two qualified strainer
definitions require the selected Word schedule. Blind/spacer/spade/spectacle
flanges, gaskets and meterruns do not acquire pipe wall fields. The lookup
does not override separate split layouts, overlapping definitions, valve ID
validation, reducing ranges, export defaults or stored masters.

Acceptance basis: original Rev L Word, with a separate Rev L CAPS export
as a schedule applicability/value comparator (not a runtime input). The
Word class ID remains as authored; the comparison workbook labels it 13421.

Windows Chrome 159, original Rev L Word: flanges 0→93, fittings 0→71
(9 ambiguous definitions still held), and misc 0→54. Valves stay 75 ready /
32 held; reducing stays out of this batch. The independent comparison matched
218/218 receiving component-code/DN/MESC/group identities and 1,734/1,744
cells across eight audited columns. Ten differences are the historical
0.344-in cells for the Word value 8.7 mm; exact decimal conversion to three
places yields 0.343 in, and the export keeps the Word metric value. The
original Rev N comparison retained all 670 ready rows and its held results
unchanged. Remaining Rev L family field receipts are unchanged after
excluding shifted CSV record positions. All private originals, Workbooks,
CSV outputs and receipts are excluded from the repository.


## Ordinary reducing fittings: exact schedule applicability

The ordinary Word layout now recognizes eight exact reducing-fitting short code and description pairs. A matched pair only enables the existing selected Word DN schedule; it does not supply a schedule value, choose between overlapping material definitions, or change a run range default. Both ends must have a unique valid designation or decimal metric wall from the selected Word table. Preserve literal schedule designations and use the existing three-decimal conversion for decimal metric walls. CAPS reference values are not applied by this change.

Regression coverage: Eight positive component pairs, ambiguous material scope, malformed and duplicate schedules, and deliberately mismatched codes/descriptions. The optional run range workflow continues to use only explicitly listed Word DNs. See the draft PR for private-source replay counts; input documents and reconciliation files are not included in the repository.

## Reducing Fittings: wall thickness in inches

Use **Review wall thickness in inches** under Reducing Fittings. A decimal dot identifies metric wall thickness, even 20.0; plain 20 is a schedule designation. The existing Word-derived inch value is mm divided by 25.4, rounded to 0.001 in. Optional CAPS comparisons require the same revision and an exact component, material, class selection, MESC and size match; they never unhold rows. The original workbook inch value stays visible even when a comparison note is edited. Download the separate comparison to retain the review; the CAPS CSV and export settings do not consume it.

## MESC-61: Reducing fitting size-pair reference review

- Match on internal class/revision, reducing component code, MESC, and both ordered DN ends before comparing rating, description, material, and both wall/schedule values.
- An operator-selected different revision remains historical evidence only, never a qualified lookup or an export input. Word ranges and existing held rows remain unchanged.

- Windows Chrome 159 replayed three original pairs. Same-revision positive: 253 ready identities and 506 ends with no differences. Same-revision class alias: 344 ready identities, 8 held Word codes, 12 unmatched workbook rows and 52 expected decimal conversion differences. Explicit historical revision: 352 identity matches, 52 expected decimal differences, zero qualified lookup values. Exports remained byte-identical in all three cases. Node tests cover both DNs, MESC, mixed revisions, duplicates, description/rating/material and wall token type. No private sources or exports committed.

## MESC-59: Word-first ordinary bolt lookup

- Draft scope: retain Word fields; compare CAPS references by explicit class and internal revision. Nominal inch evidence and material-qualified variant evidence are independent.
- Acceptance: both original Word/workbook pairs; wrong revision, class alias, duplicate identity, physical or grade conflict, review-before-apply and no change to unrelated output.

- Installed Windows Chrome 159: wrong internal revision did not stage values for the first source; the second source required explicit class mapping, offered 116 nominal inch values and withheld all 10 variant proposals after 116 material conflicts. Preview did not activate. Applying only nominal values left the consolidated export byte-identical. Private originals and private audit files excluded from the branch.
- Node controls: exact class and alias scope, mixed revisions, unique assembly and identity, diameter/quantity/length checks, independent material conflict handling, and positive authorized-field witness.

## Combined reference replay

One isolated candidate retains both the boltset workbook master and reducing size-pair panel. On Windows Chrome 159, positive and negative original pairs passed. On the positive pair, switching tabs retained 100 approved Y entries and 10 H entries; the initial combined CSV was byte-identical to the bolt-only draft run. Metric inch blanks/invalid values are incomplete evidence, never a match; regression tests keep this distinct from real differences. No fixture payloads added.

## MESC-63: Standard Fittings reference review

Standard fittings use one ordered DN and retain competing Word material definitions with source links. A workbook can show matching witnesses for either Word definition but cannot select one or add a held row to the export.

- Installed Windows Chrome 159: same-revision positive 64 ready rows, no end differences; same-revision class alias 71 ready, 9 material holds with 18 anchored definitions and 18 CAPS witnesses, 8 historical decimal differences; historical revision 80 matching identities with 8 decimal differences, no lookup approval. Exports byte-identical in all three. Node controls prevent grade candidates, other ratings or other workbook revisions from resolving a hold.

## MESC-64: Reference authority boundary

- Prior cross-class replay numbers are reference overlaps, not validation evidence. A derived project class stays distinct even when revision, component, dimensions and MESC coincide. Audit exports and fitting panels retain comparison data without qualification. Workbook-generated master proposals and old generated citations cannot supply another class; original Word holds remain unchanged.
- Acceptance: verify the project/base negative case and an exact-class positive using the real files privately, plus cross-class, historical-revision and saved-input controls.

- Windows Chrome: base reference gives zero qualified fitting rows and zero nominal/variant fills; the project CSV is byte-identical and nine source holds remain. Matched source regression retains 64 qualified fittings and supplies 100 nominal, 10 reviewed variant entries; historical revision is still excluded from qualification. Added converter checks for foreign workbook citations and reference-only comparisons.

## MESC-74: Per-file compact boltset review popup

- MESC-first exposes Review boltset choices only for compact Standard Boltsets. The same control is available from Classic mapping.
- The popup compares an owner nominal-length CSV and an explicitly scoped CAPS workbook, shows matching occurrence counts, and offers independent choices for variant codes and for nominal length. Different-class data is labeled comparison-only. No upload or default selects a conflicting value.
- Cancel is non-destructive. Apply uses the uniquely selected Word definition, keeps class/revision/material/dimensions, keeps assembly rows separate, and holds every unresolved length. Decisions are scoped to the loaded Word file; no change to global lookups. Row-level audit records the chosen nominal source.
- Acceptance replay: installed Windows Chrome, original R5 DOCX and original supplied workbook. 91/120 matched comparison occurrences; shown 270 mm values differ. Cancel preserves the original 351-row CSV byte-for-byte. Test-only choices produce 17 additional rows, with both input sources exercised and unresolved lengths held. No real export was expanded or published on the user's behalf.
- Reversible work only. Keep this change in a stacked draft until the parent reference gate and user review are complete.

## MESC-78: Source-qualified shortcuts and valve identifier review

- Boltset code shortcuts now require a matching workbook class/revision, one Word short name and material, and a unique supported code. A different reference code or missing/conflicting material is comparison only. Manual code confirmation remains available; nominal inch evidence remains independent and shows workbook witness counts versus affected Word occurrences.
- Valve review is an opt-in for source-anchored split valve identifiers only. Require the exact Word stem, suffix, DN and unique qualified definition; repeated identifiers are held across the whole Word source even if scoped out. Review never edits Word or preselects new rows. Cancel, clearing choices and reloading cannot leak approvals.
- Regression: real R5 shows unqualified code evidence without a shortcut. On the R5 363-row baseline, local test-only selection of all nine showed 372; Cancel and clearing restored the identical original data. No current deliverable was changed.

## MESC-84: Word and approved lookup inputs; CAPS output benchmarks only

This supersedes the workbook-to-master and workbook-to-profile write paths above. The Word revision and source dimensions still govern. Read-only comparison accepts same-class revision differences as metadata; alternate classes stay reference-only.

- Classic Audit and MESC-first compare completed rows without modifying any export policy. No workbook file picker remains in editable bolt masters, the compact review dialog or Smart Fill.
- Review missing fields and optionally save the reviewed Word-scoped master directly from the browser, without a required CSV transfer. Approved nominal lengths and variant codes remain separate.
- Unversioned browser masters and compact profiles do not activate benchmark-derived or unknown code values. Known owner nominal evidence remains eligible. Imported/edited benchmark citations do not qualify as production data. Review and re-enter held values from an independent approved source.
- Browser regressions compare downloads with no workbook, a matching workbook, a revision-only change and an actual field difference. Unit controls detect H and Y differences separately and cover old saved values/flags.
- No production variant mapping, private fixture or generated customer CSV is included. This fix does not clear any rows whose independent production code is still missing.

## Preserve saved lookup rows on scoped review

Saving reviewed rows upserts only the full keys reviewed. Validate the complete result before changing browser storage. Preserve quarantined legacy raw CSV for recovery only. Editing a reviewed value clears its source; supply a source for the changed value. Explicit CSV import retains its separate replacement contract. No engineering defaults changed.

## Class-aware K to H mapping

MESC-first shows one row per selected Word assembly heading with Column K, an H input, row-level origin, a Word preview and Skip/Reopen. Known spacing/punctuation aliases are accepted only on an adjacent validated Word bolt grid. Ambiguous truncated headings require a scoped in-file choice; normal matching never supplies an H code. No benchmark data is used to prefill the master.

## Reference-only short-name dropdown

An optional private JSON catalog prepopulates H suggestions by exact bolt family and normalized K. Same-class exact Word/CAPS revision ranks first; source revisions and conflicting pair codes remain visible. Selecting puts the label in the current draft only, does not approve its source and does not change export. Catalog is cached separately in the browser and can be cleared. No private pair data is distributed with source code.

- Compact boltset mapping: K and H are the only mapping columns, with alternatives, source history, and Skip/Reopen in Remarks. A single catalog code or a unique current class/Word revision code is shown as a suggestion, not an applied value; conflicts without a scoped match stay unselected. No private catalog data is committed.

- File-specific boltset short-name approvals remain active when saving a separately reviewed group. Only reviewed keys merge into browser storage; the current-file union is separately validated before any write. Skip remains scoped to the Word file.

- Reducing Fittings shows one “Expand N Word ranges” control beside readiness, with reversible Undo, an optional source-row list and remaining holds grouped by reason. It toggles the existing per-file Word-only expansion; the converter and workbook authority are unchanged.

- The expanded Word range list separates ready and held run DNs; unresolved ranges without an eligible Word DN are not counted as ready rows. The R5 browser regression covers a mixed outcome.
- Column H is a single native short-name selector. With a private catalog loaded, pick existing suggestions directly; without one, the selector offers Load catalog or explicit manual entry. Selection stages a draft only and still requires an approved source. No benchmark values are bundled in public assets.

- Boltset review is valid only in the family tab in which it was completed. Switching tabs keeps typed drafts but resets Apply and Save until the visible family is reviewed again.

### One-table boltset extraction (draft)
- Replace the ordinary Standard/Coated Column H approval workflow with one editable mapping table, a bundled JSON catalogue, and one Re-extract CAPS data action.
- Preserve exact Word definition/material and source identity. No workbook benchmarking data is activated as extraction input.
- Acceptance checks: stage without changing CSV; re-extract only mapped headings; preserve family/revision isolation; verify partial export and search-only filtering on the real UI.
- Replayed the original Word file in Chrome against the actual static bundle: 0 ready / 56 held before re-extract, then 56 ready / 0 held after four selections. A meter-run change touched only the four matching Column H cells; clearing it left 52 exportable rows. Search left downloaded bytes unchanged, and applying while on the other family did not commit pending edits.
- The public JSON contains reusable code options and owner-supplied nominal length correspondences, not private Word/CAPS files or a class-specific production mapping. Browser choices are saved by class/revision and revalidated against the current Word heading and definition. Optional instrument and special bolt-dimension tools are unchanged.

### Follow-up: prefilled codes stay visible when Word material is missing
- The mapping dropdown lists saved CAPS options independently of the matching Word studbolt definition. Repository suggestions are shown as the starting selection, but are not included in export before Re-extract.
- Without a Word definition, the code remains editable and saved separately; no guessed studbolt code or material is sent to the CSV. The optional dimension and instrument tools are collapsed below the mapping table.
- Screenshot regression covers a coated heading with missing Word definition; the ordinary instrument regression remains separate.

### MESC-95: Nominal lengths in the main editable boltset table

- Remove the ordinary nominal master CSV import/activation from MESC-first.
- Show each distinct Word mm length from the selected ordinary bolt matrices,
  with its repo-backed nominal Y value editable in the same table as H codes.
- Re-extract applies valid edits and records their provenance; pending and
  malformed edits do not change output. Blank Y holds only affected rows.
- Original 13421 Rev N on Chrome: 27 nominal lengths for 56 Coated rows;
  default export matched the prior CSV byte-for-byte. One 60 mm edit changed
  a single Y cell, and the edited result reopened identically.
- Keep instrument and compact workflows, source-definition checks, and
  corrosion-allowance precision unchanged. No private original or output is committed.

### Source occurrence preview

- MESC-first Open source opens the exact locally preserved Word table or paragraph in a read-only dialog without changing the current CAPS family, search or export.
- Highlight the actual source occurrence by stable ledger ID, not by matching repeated MESC text. Show up to two short immediately preceding Word blocks as separate context (for split heading/header tables).
- Preserve explicit technical audit links and provide Technical audit details in the contextual preview. If a source occurrence is not uniquely preserved, show the limitation and available Word text rather than substituting a different cell.
- Browser regression uses the actual R5 document and exact source ledger; the original private coated boltset document is separately replayed without publishing source or output.

### MESC-98: Incomplete boltset export (and MESC-96 suggestion guard)

- Opt in at MESC-first single-family and consolidated entries only. Unmapped H remains null; independently qualified Word and nominal fields are retained. Ambiguous G/J/AC or absent Y remain null. No change to strict family mapping or instrument qualification; invalid physical rows, conflicts and duplicate source uses remain held.
- Distinguish Ready / Incomplete (downloadable) / Held, label CSV `-incomplete`, expose unresolved fields in the audit and keep reference comparisons restricted to fully mapped rows. Generic dropdown suggestions never auto-commit.
- Native regression checks cover missing/mixed H, ambiguous material, duplicate rows, consolidated record identities and strict baseline. Actual R5 desktop replay exports an additional 120 incomplete physical rows; existing qualified count stays 328. Focused browser regression verifies scoped pending edit, explicit H selection, nominal edits, and no inappropriate coated Word definition.
- Private original replay: 56 coated and 60 standard rows export with blank H; 0 coated held, 2 Standard instrument rows still held. All CSV rows checked against source audit and 30-column field values. Selecting one coated heading qualifies 20 rows and changes only H; clearing restores exact prior bytes. No private input or output in this PR. CAPS application's acceptance of blank H is not verified.

### MESC-99: BW valve wall schedule and abbreviated Word definition

- Root cause: the valve family explicitly returned no schedule, and the UI excluded valves from schedule selection. A separate source definition omitted the leading valve type; its MESC matrix contained the complete description.
- Standalone BW / butt-weld token in a mapped valve requires Q/R from its selected, source-linked class DN schedule. Integer schedule tokens (including S) are copied unchanged; decimal mm values (including .0) use the existing 0.001-inch conversion. Existing fitting/reducing family qualification and non-BW valve values remain unchanged. Applicable schedule control appears only for files with BW valve rows. Missing, invalid, duplicate, or non-source-linked values are reviewed rather than guessed.
- Legacy valve definition recovery permits only one exact generic VLV suffix, one unmatched source matrix occurrence at the same DN/section, an explicit leading type in the matrix, and actual definition code/material facts. Competing and ambiguous descriptions stay held. Audit retains both exact source descriptions. No class-specific or MESC-specific rule.
- Original private Class 91261 Rev S actual Chrome replay: 59 ready / 5 held became 64 ready / 0 held. 35/35 BW valve Q/R pairs exactly matched the supplied same-revision workbook, using the Word schedule only as production source; 30 preexisting rows changed Q/R only, 5 were recovered, 29 non-BW rows byte-equivalent by fields. Consolidated actual replay: 266 BW component rows (64 fittings, 167 reducing fittings, 35 valves), all 266 Q/R pairs matched reference and nonblank. Unrelated consolidated holds remain separate. No private file is committed. Native falsifiers include metric .0, integer and S tokens, ambiguity, competing aliases, duplicates and missing/unselected schedules.

### MESC-102: integrated #92 and #93 release candidate

- True merge ancestry retains both exact source PR heads; only documentation conflict resolved. Production and test source bytes are those of the combined local benchmark checkout. No private inputs, receipts, or output records are included.
- Combined native regression passed. Fresh Windows Chrome replays on four retained original pairs and one R5 control (seven journeys including two same-revision explicit-mapping replays) preserved source ownership. 43,686/43,686 nonoptional cells match across 1,618 same-revision non-LAP rows after 200 explicit H selections and four scoped Y corrections. Historical mismatches remain reported, not overridden. No global nominal master changes.
- Owner approved integration, merge and preview rollout after combined hosted gates.
