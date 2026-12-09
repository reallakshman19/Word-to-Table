# Family-based CAPS workspace

The existing Docx to CAPS conversion tab opens with three steps: DOCX → HTML, HTML → CAPS and Verify. **Open advanced mapping** retains the earlier workflows, including manual mappings and the broader typed catalogue/profile path.

1. Convert the DOCX. The shared Word preservation converter builds structured HTML and the source audit.
2. In HTML → CAPS, choose Pipe or Flanges. Check the proposed Word tables and the DN schedule table, choose the corrosion allowance precision if the inch representation is not exact, and select **Review mapped rows**. The table witnesses, rejected cells and explicit exclusions are available before CSV download.
3. Download the family CSV. The 30-column family profile preserves the benchmark layout. Unprovided optional application, material and component codes are blank, not copied from a reference workbook. Other unimplemented families are shown without a download button.
4. In Verify, optionally select a one-sheet 30-column XLSX reference. This read-only comparison reports matched keys, field differences, revision mismatches, unmatched rows, and cross-family duplicates. A separate audit receipt records source/HTML/reference/CSV identities and row provenance. A highlighted original Word copy uses green for exact exported source cells, yellow for preserved but not directly exported runs, and pink for Word-to-HTML omissions.

For supported wide matrices, the MESC is the exact textual stem and suffix (retaining leading zeros). Definitions are joined only by a unique exact normalized description and inclusive DN range. Pipe, weld-neck and socket-weld rows require a unique schedule by DN. Blind, spectacle blind, spade and spacer-ring rows intentionally leave the schedule blank. Unsupported flange descriptions and conflicting keys are reported. The family output never reads the reference workbook or invents missing catalog data.

The real 11502 pair has a source-to-reference revision difference (P versus N). Independent field comparison is meaningful despite the revision difference, but it does not mean the revisions are interchangeable.