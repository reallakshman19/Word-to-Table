# CAPS: MESC-first parallel path

The Word MESC table decides which component occurrences exist. First read the nonblank MESC position and its Word DN header; then match the exact position, identifier and size to the qualified result from the earlier selected family definition/schedule tables. Values remain traceable to their Word fields. A blank or not-applicable MESC does not create a CAPS row and a missing schedule is not invented. MESC stays text, including leading zeros.

This is a separate entry point under **Docx to CAPS conversion → MESC-first (parallel)**. Load and convert the Word document once, then select a family. It uses the existing selections, class inputs and normal export policy without modifying them. The original family converter remains usable. Search only filters preview; export always states whether the selected family is partial. The audit binds Word/HTML hashes, the settings used, the row/field sources and the downloaded CSV digest. Reference XLSX never supplies mapping values here.

## B01 scope and evidence

- Wide Word matrices: Pipe, Flanges, Fittings, Valves, and Miscellaneous. Keep a physical occurrence key (family, table, row, column and DN), not a one-row-per-MESC key. If two selected positions have the same MESC/DN, keep both in review and export neither until an unambiguous rule is supported. Retain unsupported alphanumeric valve identifiers as held rows.
- No loose fallback across definition sections and no inferred data from the workbook. Only previously qualified rows with matching stem, suffix and DN evidence can be exported via the existing 30-column serializer.
- Original R5 XML: 13 Pipe and 56 Flange MESC positions. Table 15 row 2 col 3 has `7430030181` at DN15; blank Pipe DN20 has no MESC row. Separate exact-input test covers a populated MESC with a blank required schedule: size remains available for review, but no ordinary export row is created. Local logic tests cover ambiguity, duplicates, source scopes, leading zeros and preserved CSV fields; a Chrome regression of the real R5 route is included.
- This change has not been merged, deployed or accepted on the owner's Windows Chrome.

## Next batches

1. Add explicit adapters for reducing fittings with separate run/branch DNs and point/range distinctions. No auto-expansion.
2. Add boltset/joint and thermowell use keys from existing special-family logic and contextual catalogue v2, retaining all legitimate uses of a MESC rather than merging same-DN variants.
3. Add cross-family consolidated review/export with explicit held, excluded and conflict counts. Compare 11502 and R5 separately against independent frozen workbook evidence; never fill from comparison.
4. Reopen a versioned conversion receipt and verify that scope, source revision and every download hash remain associated with the same job.
