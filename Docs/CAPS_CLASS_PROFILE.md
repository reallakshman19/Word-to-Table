# Explicit CAPS class profiles

In Word-to-Table, create **Structured Word HTML** under **Word/HTML diff**.
Under **CAPS → Explicit CAPS mapping**, load that run, pick the physical table,
select the layout, and enter the physical mapping. The app does not infer
engineering values from neighbouring rows or workbook examples.

## Class controls

- **Apply explicit class values**: enter the class identifier, revision, authority,
  and profile version. Download this profile or reopen it for another run.
  A downloaded profile declares the user's input; it is not a certification.
- **Corrosion allowance (mm)** and **Rating** take one user-entered value
  each for the entire piping class. Empty means unresolved; allowance zero is
  a real value. Exact inch conversion needs no format setting. If rounding is
  needed for CAPS-30, explicitly choose the decimal places in the separate
  inch output formatting settings (decimal half-up). CAPS-28 omits Ca (in).
- Rating is never inferred from design pressure, pipe schedule or the catalog
  when a class profile is active. A plain positive whole number is stored as
  a number; other nonempty labels are kept literally. CAPS-28 omits Rating.

## Family export policy

In **2. HTML to CAPS**, open **CAPS export policy** to inspect the versioned
30-column rules used by both family and combined CSVs. DN/NPS and schedule
applicability are format rules, not replacement Word values. A required
schedule must still have evidence; you can omit optional component group codes.

Lap Joint Flanges uses the same optional group setting for its own CSV and the
combined CSV. A DN suggested from the assembly heading still requires a
confirmation in the Lap Joint Flanges subtab. If a family export revision
differs from the Word revision, download that family's CSV separately; the
batch does not mix revisions.

The built-in nominal bolt length table is off for a newly opened document.
Opt in once for this document, or leave column Y blank where no explicit
profile value exists. In **Review nominal bolt lengths**, choose an individual
metric length and select **Leave blank** or **Override with reference**.
A missing or invalid override does not fall back to the table. These choices
apply across Standard and Coated Boltsets; they never change the Word-sourced
bolt diameter (W) or metric bolt length (X). The audit records the rule,
choice, and any override reference. Changing the policy clears old previews
and downloads so the next run uses the current settings.

## Instrument assembly boltsets

Open **Standard Boltsets → Instrument assembly boltsets** for assemblies
that have one identifiable Lap Joint Flange and one studbolt item. Pipe DN
is suggested from the instrument connection heading. The count and MESC
come from the studbolt item. Other standard Word boltset tables can suggest
diameter and millimetre length only when their matching MESC rows agree.
Their DN and count are not copied. Confirm a Word studbolt material
definition, the dimensions, a distinct CAPS variant code, and a source
reference before exporting. Unconfirmed or ambiguous assemblies remain in
Audit; existing standard boltsets are independent. Column Y still uses the
shared nominal-length policy and is not calculated from millimetres.

## Physical layouts

Confirm a single-DN suffix matrix, a full-MESC run/branch table, an inclusive
run-range table, or a bolt set. For range tables enter the permitted run DN
series. The converter does not manufacture a series from endpoints. For bolt
sets bind the variant and pipe DN separately, plus count, metric length and
inch diameter token where present. An optional physical component identifier
provides another exact discriminator, without altering Short name. Raw source
cells and profile inputs are preserved in downloaded evidence. Alphanumeric
MESC remains unresolved until a qualified source rule is supplied.

### Thermowell lengths and assembly uses

For **Thermowell lengths**, select the preserved title cell, the physical
Length (mm) / MESC header row, then the data table and its two columns. These
can be in the same table or in separate tables in the same Word story, in
source order. A single explicit DN comes from the title; ranges, mixed DNs,
missing titles, and invalid or fractional stem lengths stay unresolved.
Stem length is retained in the evidence, never written to Bolt length. A
catalog key may use the exact heading as its component token, or use the
explicit component identifier column when a distinct token is present.
The legacy provisional view no longer substitutes DN 50 or guesses a
thermowell code, application or material.

For **Assembly uses**, select the assembly title, data rows and exact
component description, quantity and full MESC columns. All valid uses remain
in evidence, including repeated references to the same MESC. The assembly
title DN and use quantity do not supply component DN or bolt count. A matching
class/revision v2 catalog may contribute a canonical single-size record only
from a unique exact MESC and component token, constrained by the selected
family if supplied. A mixed table can leave family unset; multiple matching
families remain ambiguous. Repeated uses of the same catalog identity retain
separate provenance but produce one canonical candidate. Bolt-set selection
is not inferred from a generic assembly description; use an explicit bolt
table and variant for those fields.

## Contextual catalog

Import a local JSON snapshot with schema caps-db/v2. It declares version,
authority, classId, revision, and rows. Rows contain mesc, kind, family and
contextual fields: single needs dn; pair needs dn and branchDn; bolt needs
pipeDn and variant. Add component if the source mapping includes a component
identifier. Optional dimensions not used by the kind must be absent or null.
Use values for named properties and units for explicit metadata. Choose
which catalog field supplies each CAPS output. An approved alternate name
must be represented by its exact source token in the versioned catalog.
Multiple records matching the same complete key stay ambiguous. Catalog and
class revision mismatch leaves catalog-backed fields unresolved, but does
not hide mapped source fields. The previous caps-db/v1 format remains
available for earlier single-DN mappings without contextual profile inputs.

The typed export policy is still separate. For example, if bolt rows use an
explicitly inapplicable Size 1 DN, the export policy must permit its null.
Record-level problems remain in the audit. No reference workbook is shipped
as a production catalog, and no example class values are preloaded.
