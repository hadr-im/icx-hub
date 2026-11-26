# ICX Hub — Specification

> Status: **CONFIRMED** (2026-11-25). Build in the order of §14.
> Changes to these rules are agreed in conversation first, then written here. This file is the
> source of truth.

---

## 1. Purpose

ICX Hub is for AIESEC's **incoming** exchange (ICX) departments. Its main job is to let members track
**sales leads**: organisations (schools, companies, NGOs, training centres…) that might host
incoming EPs. It will later also track incoming **approvals** and **applicants** from EXPA.

It is a **separate application**, built by copying the EPs Tracking Tool (outgoing) and changing it.
The two apps share no data.

---

## 2. Relationship to the EPs Tracking Tool

| | |
|---|---|
| Codebase | New repo `icx-hub`, copied from `eps-tracking-tool` |
| Database | New Supabase project |
| Hosting | New Vercel project |
| Google sign-in | New OAuth client (different redirect URIs) |
| Data | Starts empty. No import from the old Google Sheet (may be requested later) |
| Design | **Identical** — same components, layout, fonts, colours, spacing |

**Kept and adapted:** auth (JWT + Google + OTP reset), account requests/approval, members page,
settings, comments, dashboards, admin dashboard, mobile card layouts, pagination, filters, search.

**Removed:** Dispatch, Manual Leads, Transitioned EPs, Under Process, EP transitions,
EXPA leads sync, Google Sheet enrichment, all lead-related cron jobs.

---

## 3. Departments & products

| Department | Products | Colour |
|---|---|---|
| **IGV** | GV | GV red `#F85A40` |
| **IGT** | GTa, GTe | GTa teal `#0CB9C1` for the department; GTa teal / GTe orange `#F48924` for the product badges |
| **BD** (Business Development) | — | AIESEC purple `#7552CC` |

IGV and IGT each own a CRM. BD owns no CRM; it validates the other two.

---

## 4. Roles

Same role set as the outgoing app. **BD reuses them:** a BD "manager" is a `TEAM_LEADER` in the
BD department with no members under them, and is labelled **Manager** in the UI.
**BD has no ordinary members**, only its VP and its managers.

| Role | Exists in |
|---|---|
| Member | IGV, IGT |
| Team Leader | IGV, IGT |
| Manager (= Team Leader, no members) | BD |
| VP | IGV, IGT, BD (one each) |
| LCP | LC-wide, no department, no CRM of their own |
| Admin | LC-wide, no department, no CRM of their own |

**Position limits:** 1 LCP · 1 VP IGV · 1 VP IGT · 1 VP BD · 1 Admin. A position that is already
filled is hidden from the sign-up "Your position" dropdown.

---

## 5. Sign-up & account approval

- Each **VP approves sign-ups for their own department**. VP BD approves BD.
- **VP, LCP and Admin** accounts need a **privileged sign-up code** at sign-up, as in the outgoing app.
  The code lives in an environment variable, **never in the repo** (`PRIVILEGED_SIGNUP_CODE`).

---

## 6. Permissions

"Own" = leads the user created. "Dept" = their department's CRM.

| Action | Member | TL | VP | LCP | Admin | BD (all) |
|---|---|---|---|---|---|---|
| Have their own CRM & add leads | ✓ | ✓ | ✓ | — | — | — |
| Edit a lead | own | own | own | — | — | — |
| View department CRM | — | dept | dept | all | all | IGV + IGT |
| Comment on a lead | own | dept | dept | all | all | IGV + IGT |
| Validate / un-validate | — | — | dept | all | **✗** | IGV + IGT |
| Reassign a lead | — | dept* | dept* | — | — | — |
| Delete a lead | own** | own** | own** | — | — | — |

\* **Only** when the current owner has left (their account is disabled).
\*\* **Only while unvalidated** — see §7.6.

**Only the owner ever edits a lead.** Everyone else who can see it can only view and comment.

---

## 7. The CRM

### 7.1 Columns (in this order)

**Identity fields** can be edited by the owner at any time.
**Tracking fields** are locked and greyed out until the lead is validated.
**Auto fields** are never typed by anyone.

| # | Column | Group | Type | Kind |
|---|---|---|---|---|
| 1 | Member Name | Member Data | owner's name | auto |
| 2 | Customer Name | Customer | text | identity |
| 3 | Suspect validation | Sales | checkbox | validation (§7.4) |
| 4 | Status | Sales | dropdown | tracking |
| 5 | Field | Customer Data | dropdown | identity |
| 5b | **Product** *(IGT CRM only)* | Customer Data | dropdown: GTa / GTe | identity |
| 6 | Address (Flexible) | Customer Data | dropdown + free text | identity |
| 7 | Phone Number(s) | Customer Data | **multiple** | identity |
| 8 | Email(s) | Customer Data | **multiple** | identity |
| 9 | First Contact Date | First Contact Date | date | auto |
| 10 | Cold Call | Virtual Sales | checkbox | tracking |
| 11 | Cold Email | Virtual Sales | checkbox | tracking |
| 12 | Contacted via LinkedIn | Virtual Sales | checkbox | tracking |
| 13 | Meeting Dates | Meetings | **multiple** dates | tracking |
| 14 | Meetings Output | Meetings | free text | tracking |
| 15 | Number of Meetings | Meetings | number | auto |
| 16 | Important Note | Notes | dropdown | tracking |
| 17 | Notes | Notes | free text | tracking |
| 18 | Closing Date | Closing | date | auto |
| 19 | Closing Status | Closing | dropdown | tracking |
| 20 | Number of Openings | Closing | number | tracking |

### 7.2 Automatic rules

| Field | Rule |
|---|---|
| **First Contact Date** | Set the first time **Cold Call** is ticked. Never changes afterwards. Cold Email and LinkedIn do **not** set it. |
| **Cold Call** | One-way: once ticked it cannot be unticked. |
| **Cold Email / LinkedIn** | Can be ticked and unticked freely. |
| **Number of Meetings** | The count of Meeting Dates. It cannot be typed, so the two can never disagree. |
| **Closing Date** | Set the first time a Closing Status is chosen. Never changes, even if the status changes later. |
| **Number of Openings** | **Required** when Closing Status = *Closed won*. |
| **Status** | Starts at *Stranger* on creation. |

### 7.3 Dropdown values (fixed in code)

**Status:** Stranger · Contacted · Interested · Signed · Rejected · next sales peak

**Field:** Company · Startup · Training Center · Store · Agency · Private University · NGO · Gym ·
public org · Art Club · School · Cultural Center

**Address (Flexible):** Khezema · Sahloul · Hammem Sousse · Novation city · Sousse Ville ·
Kalaa Kebira · Kalaa Seghira · Jawhra · Msaken · Bouficha · Akouda · Hergla · Hay Riadh · Ksiba ·
Sidi Bou Ali — **plus free text** when the place isn't listed.

**Important Note:** Responsible not there · Unsure (needs another meeting) · Wrong number ·
No budget · Did not pick up · Not interested

**Closing Status:** Closed won · Closed lost · Closing without continuing the process

**Product (IGT only):** GTa · GTe — one per lead.

### 7.4 Validation ("Suspect validation")

- A new lead is **unvalidated**. Its identity fields can be edited; its tracking fields are locked
  and the row is greyed out.
- **Exception: a VP's own leads skip validation.** They are trackable straight away, the VP's own
  CRM has no validation column or filter, they never count as "waiting", and nobody can validate
  them. BD and the others still see them and can comment.
- **Who can validate:** BD (IGV + IGT), the VP of that department, the LCP. **Not** the Admin,
  **not** Team Leaders, **not** the owner.
- **Un-validating** is allowed, by the same people. The tracking data is **kept**; it just locks again.
- Editing identity fields on a validated lead does **not** remove its validation.
- Who validated a lead, and when, is recorded. This feeds the BD dashboard.

### 7.5 Duplicates

When a lead is added, or an identity field is edited, it is checked against **every** lead in
the app, in every department. There are two strengths of match.

Three things identify a lead: **name, phone numbers, emails.** The address is **not** used.

**Same lead: refused.** The same name (ignoring case, accents, punctuation) **and** at least one
shared phone or email. *"This lead already exists in **your CRM** / **{member}'s CRM ({position},
{department})**."* — no "Add anyway". Also refused when an edit (rename, new contact) would make a
lead identical to another.

**Same contact: a warning.** A phone or an email already belongs to another lead. One person
can own two businesses with the same contacts, so this does not block: the user sees who has it
and can choose **Add anyway** / **Save anyway**.

| Match | How it is compared |
|---|---|
| Any phone number | digits only, with a leading `216` dropped: `+216 98 779 977` = `98 779 977` = `98779977` |
| Any email | case ignored |

Messages, one per matching lead:
- shared contact only: *"A lead with the same **phone number / email / phone number and email** (already) exists in …"*

**Similar name: also a warning.** The name matches an existing lead, but **none** of the
phones or emails do.

- **Identical** name, ignoring case, accents, punctuation and extra spaces: `École Al-Amal` = `ecole al amal`
- **Similar** name: one contains the other, or they are close by trigram similarity (Postgres
  `pg_trgm`; the threshold gets tuned on real names once there's data), e.g. *"Ecole X"* and
  *"École X Sousse"*

Shown as one plain line per lead: *"A lead with the same / a similar name exists in **{member}'s CRM
({position}, {department})**."* (or *"…already exists in your CRM."*), then **Add anyway**.

A name is never enough to block on its own. Generic names repeat (there are plenty of
*"Ecole Primaire Al Amal"*), while a phone number or an email belongs to one customer.

### 7.6 Ownership & deletion

- A lead belongs to the person who created it, in **their** department.
- It **cannot be moved** between IGV and IGT.
- It can be **reassigned** by that department's TL or VP **only if the owner has left**
  (account disabled).
- **Deletion** exists for one purpose: a lead created in the wrong department, deleted and then
  re-created in the right one. So:
  - only the **owner** can delete,
  - only while the lead is **unvalidated**. A validated lead has to be un-validated first (§7.4),
    which means a validator has to agree,
  - deleting frees its name, phones and emails, so it can be added again elsewhere.

### 7.7 Comments

The same comment thread as the outgoing app, one thread per lead. Anyone who can see the lead
can comment.

---

## 8. Adding a lead

An **Add** button opens a dialog. **Required:** Customer name · Field · at least one phone
**or** email · Product (IGT only). Address is optional. Duplicates are checked before saving (§7.5).
After saving, the lead appears in the owner's CRM as unvalidated.

---

## 9. Pages per role

*(Final menu labels to be confirmed during the build.)*

| Role | Sidebar |
|---|---|
| Member | My CRM · My Dashboard · Settings |
| Team Leader | My CRM · Department CRM · My Dashboard · Team Dashboard · Settings |
| VP (IGV/IGT) | My CRM · Department CRM · Dashboards · Global Dashboard · Requests · Members · Settings |
| BD Manager | IGV CRM · IGT CRM · BD Dashboard · Settings |
| VP BD | IGV CRM · IGT CRM · BD Dashboard · Requests · Members · Settings |
| LCP | Department switcher (as today) · CRMs · Dashboards · Global Dashboard · Settings |
| Admin | Same as LCP + Admin dashboard |

*Approved* and *Applicants* are added later (§11), with this visibility:

| Page | Member | TL | VP | LCP | Admin | BD |
|---|---|---|---|---|---|---|
| Applicants | view only | ✓ | ✓ | ✓ | ✓ | ✗ |
| Approved | ✗ | ✓ | ✓ | ✓ | ✓ | ✗ |

---

## 10. Dashboards

Rebuilt on the new CRM. Same components and layout as today.

- **Tiles** (as built): Leads · Cold calls · Meetings · Signed · Waiting validation. *Closed won*
  and *Virtual sales* were dropped at review (2026-11-26); closings and openings stay in the
  Closings ring.
- **My / Team / Global:** status breakdown (Stranger → Contacted → Interested → Signed), virtual-sales
  activity (cold calls, emails, LinkedIn), meetings held, closings (won / lost / …), openings
  secured, leads waiting for validation. Same period filter as today.
- **BD dashboard:** leads waiting for validation · validated per department and per member ·
  status breakdown · closing breakdown.
- **Admin dashboard:** kept, with data completion recalculated on the new columns (§10.1).

### 10.1 Data completion: **decided later**

Not decided yet, and it doesn't need to be: it only feeds the admin dashboard, which gets built
**last**. The definition will live in a single function, so changing it later won't touch
anything else. Two candidates are kept here for when we come back to it.

**Simple option.** Of a member's validated leads, the share that have **Address**, **Status
past Stranger** and **Notes** all filled. Easy to explain, but it marks down leads nobody has
started working on yet.

**Event-based option (recommended).** Below.

**Principle: completion measures whether the work was *recorded*, not whether the sale was *won*.**
A member who logs every call on a customer that says no should score 100%. Two measures are kept
apart on purpose. *Activity* (were leads worked?) is already on the dashboards. Completion asks
whether what happened was written down.

So, as in the outgoing app, each check only applies **once the thing that should have been
recorded has actually happened**. An untouched lead is never "incomplete". It just hasn't been
worked yet.

| # | When this has happened… | …this should be filled | Why it matters |
|---|---|---|---|
| 1 | The lead is validated | **Address** | Needed to plan visits. It's the one identity field the form leaves optional |
| 2 | The first cold call is made | **Status** moved past *Stranger* | A called lead still marked Stranger is a stale pipeline, and stale pipelines lie on every dashboard |
| 3 | The first cold call is made | **Important Note** or **Notes** | The call happened and nobody knows what was said. This is the gap that hurts most when a lead is reassigned |
| 4 | A meeting date is logged | **Meetings Output** | A meeting with no recorded outcome can't be followed up |
| 5 | Status = **Rejected** | **Important Note** (the reason) | Without the reason, the department never learns why it loses |
| 6 | Status = **Signed** | **Closing Status** | A signed lead with no closing status is missing from every closing figure |

- **Score** = checks passed ÷ checks that apply, across all of a member's validated leads.
- **Grace period:** a check only counts **48 hours** after its trigger, so a call logged at 6 pm
  isn't "incomplete" at 7 pm.
- **Not scored:** Customer name, Field, phone/email and Product (the form already requires them),
  Cold Email/LinkedIn (activity, not data), and Number of Openings (already required for
  *Closed won*).

---

## 11. EXPA: Applicants & Approved (designed 2026-11-26)

**Source.** One sync of our LC's incoming applications from EXPA (`allOpportunityApplication`,
`opportunity_committee` = our LC), modelled on the Google Sheets "ICX applicants" script:
applications created from the season start (env `EXPA_APPLICATIONS_FROM`, default 2026-02-01),
skipping applicants whose **home LC is our own LC**. A person whose name contains "deleted" is
shown as **Withdrawn**. Product from the opportunity's programme (7 GV · 8 GTa · 9 GTe), so
**GV → IGV, GTa/GTe → IGT**.

**Schedule.** A cron job (cron-job.org) every **30 minutes**, with a **watermark**: only
applications EXPA has touched (`last_interaction`) since the newest `updated_at` we hold, less a
small overlap. `?full=1` re-sweeps the season. Protected by `CRON_SECRET`.

**New-applicant email.** Each application seen for the first time sends the script's email
template to the **team leaders and the VP of the department** that owns its product (GV → IGV,
GTa/GTe → IGT). The very first import sends nothing (it would mail the whole season).

**Visibility.** IGV sees GV only, IGT sees GTa and GTe; the LCP and the Admin see the department
selected in the switcher. Not linked to CRM leads.

| Page | Member | TL | VP | LCP | Admin | BD |
|---|---|---|---|---|---|---|
| Applicants | view | view | view | view | view | ✗ |
| Approved | ✗ | ✓ | ✓ | ✓ | ✓ | ✗ |

**Applicants** (read-only, until approval — an approved EP moves to Approved, so it is never listed twice): ID · Full Name · Home LC · Home MC ·
Opp-id · Opportunity · Product · Opportunity provider · Email · Phone · CV · Backgrounds · Applied At · Experience end date ·
Experience start date · Status. (Experience dates fall back to the applied slot's dates until
EXPA sets them at approval.)

**Approved** (approved / realized / finished / completed): Full Name · Member (assigned on) ·
Status · EP ID · CV · Approval date · Home LC · Home MC (with the country's flag) · Opportunity ·
Product · Opportunity provider · Start date · REA date · Finish date · Comp date · Comments.
The member is assigned by the department's TLs and VP, and by the LCP and Admin; comments as on leads.

**Filters** (both pages): search, status, **country** then its **LC**, **approval date range**,
and **project** for IGV (On the Map, Green Leaders… from the opportunity's project) or
**product** for IGT.

**Assigning & tracking.** One member per application, assigned from Applicants (and kept on
Approved) by the department's TLs and VP, the LCP and the Admin. **My Applicants** lists a member's
assigned applicants until approval, with tracking only they tick: Contacted · Process Group ·
Moral Interview · Notes, plus Technical Interview and Task for GT, Introduction Video for GV.
Shown read-only on Applicants, except on the viewer's own assigned rows. Comments on every
applicant (a yellow corner with the count on the name, "Comments (n)" in the last column).

**Manual applicants (offline process), built 2026-11-27.** Someone processed before applying
is added by hand on **Manual Applicants** (TLs and VP of the department, the LCP and Admin add, edit
and delete; members see them): full name, phone, email, CV link, IR group (LC), opportunity,
product (IGT: GTa / GTe) and the member following them. They are assigned, tracked and commented on
like EXPA applicants, and appear on the member's My Applicants. When they apply, **Link applicant**
(on the Applicants search row) picks the EP by name from the EXPA applicants not linked
yet, then the manual applicant by name, then Link: the manual applicant's member and tracking
**replace** the EXPA one's, comments from both show together, and the manual one moves to the
"Linked" tab (hidden, never deleted). **Unlink** there restores both; linking is one-to-one, so
re-linking returns the previously linked manual applicant to the list. Deleting a manual applicant
works only while it is not linked. No automatic matching.

**Dashboards.** Applicants and approvals figures, Home LC / Home MC breakdowns, and the
opportunity **backgrounds** (for GTa/GTe) on the department dashboards.

---

## 12. Design

- **Identical** to the EPs Tracking Tool: components, fonts (including the brand face), spacing,
  radii, cards, tables, mobile cards.
- Status / Important Note / Closing Status pills use the **pastel badge style of the current app**,
  not the saturated colours of the Google Sheet.
- The CRM table is wide: horizontal scroll with **Member Name and Customer Name frozen** on the
  left, grouped header bands as in the sheet (Member Data · Customer · Sales · Customer Data ·
  First Contact Date · Virtual Sales · Meetings · Notes · Closing).
- Mobile: the existing expandable card layout.
- App name **ICX Hub**, in the same font and colours as today.

---

## 13. Decided later (does not block the build)

| Topic | When |
|---|---|
| Data completion rules (§10.1) | Before the admin dashboard is built, which is the last step |
| Importing the old Google Sheet | Only if you ask for it |

## 14. Build order

1. **Foundation.** New repo, database, Vercel project and OAuth client. Departments, roles,
   sign-up with position limits and the privileged code, account requests.
2. **The CRM.** Lead model, the Add dialog, duplicate checks, the table with grouped headers and
   frozen columns, the mobile cards, auto-fill rules, validation locking, comments.
3. **Visibility.** My CRM, Department CRM, the BD view of IGV and IGT, LCP/Admin department
   switcher, reassignment when an owner leaves, deletion.
4. **Dashboards.** My, Team, Global, BD.
5. **EXPA.** Approved and Applicants, after their design sessions.
6. **Admin dashboard**, once data completion is decided.

Each step is shown to you working before the next one starts.
