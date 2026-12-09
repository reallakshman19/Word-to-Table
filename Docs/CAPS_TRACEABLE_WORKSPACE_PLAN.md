# Docx to CAPS: auditable workspace design

Keep the existing Word parser, explicit mapper and typed exporters. Replace the long page with one workspace at a time. Every workspace remains directly reachable; an unfinished dependency shows its next action instead of locking navigation or clearing work.

| Workspace | One main action | Evidence and exceptions shown there |
| --- | --- | --- |
| 1. Source and Word audit | Load and inspect DOCX | Filename, source identity, piping class/revision, tables, preserved/changed/omitted counts, and original locations. Keep structured HTML, Word-to-HTML review and its JSON audit together. |
| 2. Table scope and mapping | Review and save a selection | Table/row/column preview, applied preset and overrides, mapped and excluded occurrences, tables or columns not reviewed, and overlaps. Find by MESC or go back to the exact Word cell. |
| 3. Component data and exceptions | Resolve catalogue bindings and recheck | Show each unresolved field by reason: missing field, absent key, ambiguous key, wrong revision, or incompatible unit. Distinguish Word evidence, explicit entries and catalogue values; never promote benchmark data. |
| 4. Export check and downloads | Check rows, then download CSV/XLSX | Explicit profile/version, eligible and rejected counts, and per-row reasons. Enable safe partial output only under the existing export rules, and label it partial. No export when zero qualify; still allow audit and Word review. |
| 5. Original Word review and trace | Open the highlighted original copy and audit | Yellow: preserved but not exported. Green: directly traced to a real downloaded row/field. Pink: Word-to-HTML omission. Explain range-derived evidence separately. Link each group to Word location or export row where supported. |

## Evidence and invalidation

Use the current source and HTML hashes, explicit selected table coordinates, catalogue digest/version, export profile and downloaded artifact digests. The small status summary must be derived from actual data, not a manually marked completion flag. A reported row should be traceable through the same mapping evidence going forward or back; do not silently join on a description or MESC alone.

- Navigation doesn't run conversion, change selections or discard evidence. A new Word file invalidates all dependent results.
- Editing a matrix invalidates affected mapping/export results, but retains Word evidence and unrelated reviewed selections. Catalogue changes preserve Word/table scope but invalidate dependent mappings and exports; reject malformed or wrong-revision imports without deleting work.
- Changing export rules invalidates the export check, not Word parsing or table scope. Previously downloaded files stay valid for their own receipt, never for the current edited run.
- A run with zero eligible rows still exposes the rejection audit and yellow-only Word review. Green is based on actual downloaded artifacts, not preview eligibility.
- Existing JSON audits remain downloadable. A consolidated work receipt should link their digests and the outputs; always distinguish this from cross-session restore. Reload recovery is a separate feature and must not be advertised until supported.

## Delivery sequence

1. Move the main conversion tab last and add actual checkpoint counts without disturbing legacy tabs.
2. Split the active workspace into Source, Scope, Resolve, Export and Trace. Move shared controls rather than duplicate them. Preserve reviewed selections during backtracking; attach next-action links at the exception that needs attention.
3. Add row/field evidence drill-down and a single downloadable receipt, reusing existing evidence. Verify input changes invalidate only their dependent results.
4. Replay the real Native Word run in Windows Chrome: zero-export catalogue-missing case, two reviewed matrices, a wrong-revision catalogue, a verified partial export, and the highlighted original reopened. Verify no unchanged text is modified and no green appears before a download. Benchmark-only results remain labeled as such.


The first workspace split gives Scope and Resolve separate navigation and moves
the single shared class and catalogue controls into Resolve. The legacy CAPS
tab gets those same controls back. Resolve shows per-field failure reasons and
keeps a recheck action when the catalogue changes. Navigation itself does not
load a source or replace a reviewed matrix. The default is one step at a time, with an explicit Show all steps option.
The fifth stage now offers the highlighted original copy and a SHA-256 receipt. The receipt identifies the export, mapping and available Word audits and files downloaded in this session; it does not restore a workspace after reload.
