# Family-based CAPS workspace

The existing Docx to CAPS conversion tab opens with three steps: DOCX → HTML, HTML → CAPS and Verify. **Open advanced mapping** retains the earlier workflows, including manual mappings and the broader typed catalogue/profile path.

1. Convert the DOCX. The shared Word preservation converter builds structured HTML and the source audit.
2. In HTML → CAPS, choose Pipe, Flanges, Fittings, Reducing Fittings, Valves, Standard Miscellaneous or Flanged Thermowells. Check the proposed Word tables and DN schedule source, then select **Review mapped rows**. The corrosion allowance control shows the source in mm and the proposed CSV value in inches. If **Exact only** cannot represent the value, choose a precision explicitly. That choice applies to all families in the current Word run; it immediately reviews the active family and invalidates prior reviews and download receipts that used a different precision. Review and download those families again. The audit records the source, selected precision, rounding rule and CSV value. Rows waiting for class settings are tracked separately from mapping errors and explicit exclusions.
3. Download the family CSV. The 30-column family profile preserves the benchmark layout. Unprovided optional application, material and component codes are blank, not copied from a reference workbook. Other unimplemented families are shown without a download button.
4. In Verify, optionally select a one-sheet 30-column XLSX reference. This read-only comparison reports matched keys, field differences, revision mismatches, unmatched rows, and cross-family duplicates. A separate audit receipt records source/HTML/reference/CSV identities and row provenance. A highlighted original Word copy uses green for exact exported source cells, yellow for preserved but not directly exported runs, and pink for Word-to-HTML omissions.

For supported wide matrices, the MESC is the exact textual stem and suffix (retaining leading zeros). Definitions are joined only by a unique exact normalized description and inclusive DN range. Pipe, weld-neck and socket-weld rows require a unique schedule by DN. Blind, spectacle blind, spade and spacer-ring rows intentionally leave the schedule blank. Unsupported flange descriptions and conflicting keys are reported. The family output never reads the reference workbook or invents missing catalog data.

The real 11502 pair has a source-to-reference revision difference (P versus N). Independent field comparison is meaningful despite the revision difference, but it does not mean the revisions are interchangeable.

## Fittings and Reducing Fittings

- Fittings uses the same source-backed wide-matrix export. Standard and alternative scopes remain separate; definitions must come from the same scope. Butt-weld rows use their exact DN schedule; socket-weld rows leave it blank.
- Reducing Fittings reads preserved tables with explicit Run × Branch columns or Branch / Run min. / Run max. columns and exact MESCs. The key includes **both** run DN and branch DN. Each matrix is processed independently and duplicates are reported, not overwritten.
- True ranges are not expanded unless the user enables **Expand run ranges using only the DNs listed in the selected schedule table**. The explicit series must include both bounds; it is not an integer sweep. The receipt retains bounds, audit cell identities, and the selected series. Point ranges retain their single value without expansion.
- Applicable schedules are looked up separately for run and branch. Socket-weld reducing couplings, inserts and tees leave both schedule fields blank. Confirmed direct Word values can be green; an expanded run value is not marked as an exact transfer from a range boundary.

## Valves

The Valves tab converts the preserved Valves DN/MESC matrices and joins a unique description and DN to the valve definitions within the same Standard or Alternative source scope. This keeps equal-looking descriptions at different DNs, and threaded versus socket-weld variants, distinct. The source material cell is emitted as written, including body/trim spacing and line breaks. The 30-column profile leaves branch, schedule, bolt, and unavailable optional code fields blank. The reference workbook is only used for Verify; it does not supply any output values.

### Standard Miscellaneous

Only Standard matrices and component definitions participate. Each row uses the matching Standard description and DN range, with the MESC suffix joined to its preserved stem. Orifice flange sets and butt-weld Y-strainers use the selected schedule at the exact DN. Gaskets, meter runs, threaded hex plugs and flanged Y-strainers leave schedule blank; unknown descriptions stay in the audit. The piping-class rating is not the rating in a component description. Reference check keeps known boltsets and deferred Alternative rows out of the Standard comparison and separately reports unclassified OT rows.

### Coated Boltsets

Select the preserved coated tables and the Word studbolt definition. Enter its exact short name and an explicit CAPS code for each title in the editable mapping profile. This profile is scoped to the current Word run, not populated by the reference workbook. The export key is variant title, pipe DN and MESC: the same MESC may repeat across DNs or variants. Pipe DN, count, diameter, metric length and MESC come from the physical bolt row; material and primary short name come from the selected Word definition. Inch length comes from the existing nominal lookup (not arithmetic rounding); the receipt states that rule and both the source and configured fields. Unsupported rows are reported without suppressing independent valid rows. Workbook-only coated variants appear as missing in Verify and are not manufactured. Standard boltsets are not part of this CSV.

### Standard Boltsets

The Standard Boltsets tab uses the same physical-row mapper with an independent profile and CSV. It discovers explicit Std/Standard boltset titles only within Bolting. A shared MESC in coated rows or assembly-use lines does not establish a standard boltset row. Verify scopes the workbook by boltset family and reports any unmatched reference rows without exporting them.

### Flanged Thermowells

Standard flanged thermowells require an explicit single-DN title, the adjacent Length (mm) and MESC headers, and exact full MESC cells. Each title joins a unique Instruments definition with the same description and exact DN. A length stated in the title must match the length cell. If the title also states NPS, it must agree with the DN/NPS profile. The export key is short name, DN and MESC: a named length variant may share a MESC with the general list. The review and receipt preserve the length and its source location; the 30-column layout has no dedicated stem-length column. Schedule, branch, bolt and unprovided optional code fields remain blank. Reference XLSX values never feed the export.
