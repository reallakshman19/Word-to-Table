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

## Next batches

1. Add thermowell, instrument boltset and lap-joint use adapters; add bounded reducing-range expansion only if its existing explicit, source-backed qualification can be respected here.
2. Add cross-family consolidated review/export with explicit held, excluded and conflict counts. Compare 11502 and R5 separately against independent frozen workbook evidence; never fill from comparison.
3. Reopen a versioned conversion receipt and verify that scope, source revision and every download hash remain associated with the same job.
