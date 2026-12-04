# Manual tests

Things to check by hand in the browser. Each step adds its own list; tick
them off as you go. Automated checks already passed for the server side of
each item. These are about how it looks and feels.

Run it: API with `npm run dev` in `backend/`, web with `npm run dev` in
`frontend/`, then open **http://localhost:5173**.

> Accounts you create here are real ones in the database. Each post (VP per
> department, LCP, Admin) holds **one** person, so a test VP blocks the real
> VP from signing up until that test account is disabled or deleted.

---

## Step 1: accounts, sign-up, sidebar

### Sign-up form
- [ ] The page says **ICX Hub**, not "EPs Tracking Tool"
- [ ] **Phone number** field: typing letters does nothing, it stops at 8 digits,
      and 7 digits shows *"Phone number must be exactly 8 digits"*
- [ ] Pasting `+216 98 765 432` into the phone field leaves `98765432`
- [ ] **Position → Manager (Business Development)**: the department is fixed to BD
      and can't be changed
- [ ] **Position → Member** or **Team Leader**: the department list shows IGV and IGT
      only, with no BD
- [ ] **Position → VP**: all three departments are listed; one that already has a VP
      is greyed out with "has a VP"
- [ ] VP, LCP and Admin ask for the **sign-up code**; the others don't
- [ ] With the code, the button says **Create account** and you go straight in;
      without one it says **Submit for approval**
- [ ] Once the LCP and Admin are taken, they disappear from the position list

### Google sign-in
- [ ] "Sign in with Google" goes to Google and back
- [ ] The second step asks for **phone number** and position

### Approval
- [ ] A member sign-up can't log in yet, and the message says it's waiting for the VP
- [ ] The VP sees it under **Requests** and can approve it
- [ ] After approval the member can log in
- [ ] The **VP BD** sees BD requests only, not IGV ones

### Sidebar for each role
- [ ] **IGV/IGT member:** My CRM · My Dashboard
- [ ] **Team Leader:** + Department CRM · Team Dashboard
- [ ] **VP:** + Global Dashboard · Requests · Members
- [ ] **BD manager:** IGV CRM · IGT CRM · BD Dashboard, with no "My CRM"
- [ ] **VP BD:** the BD menu + Requests · Members
- [ ] **LCP:** IGV / IGT / BD switcher; switching changes the colour and the menu
- [ ] **Admin:** like the LCP, plus **Admin**
- [ ] BD's sidebar shows the purple **ICX Hub** wordmark (no product artwork)
- [ ] A BD team leader is called **Manager** (sidebar chip "MGR", Members, Settings)
- [ ] On the **Members** page in BD, the menu offers no "Promote / Make a Member"

### Misc
- [ ] Opening a page you're not allowed on sends you to your own home page,
      not to an empty CRM
- [ ] Mobile width: the sidebar collapses and the sign-up form fits the screen

---

## Step 2: the CRM (My CRM)

Sign in as an **IGV** member and, separately, an **IGT** member.

> Validating needs someone else's eyes: BD, the department VP or the LCP.
> Since step 3 they do it from the **IGV CRM / IGT CRM** pages (the
> *Suspect validation* checkbox).

### Adding a lead
- [ ] **Add lead** opens the dialog; Customer name, Field and at least one phone
      **or** email are required, Address is optional
- [ ] IGT shows a **Product** choice (GTa / GTe) and requires it; IGV doesn't ask
- [ ] A phone with fewer than 8 digits shows "Needs 8 digits"; `+216 98 765 432`
      is accepted
- [ ] **Add another** adds a second phone / email; the ✕ removes one
- [ ] Address suggests the listed places and also accepts something typed
- [ ] A phone or email another lead already has (in **any** department) is
      **blocked**: *"This lead already exists in IGV, owned by …"*, and the
      Add button stays disabled until you change it
- [ ] Same check for an email typed in different case (`HR@X.COM` = `hr@x.com`)
- [ ] A name like an existing one (`ecole al amal` vs `École Al-Amal`) with new
      contacts only **warns**, lists the match, and **Continue anyway** saves it
- [ ] The new lead appears at the top, status **Stranger**, marked **Waiting**

### The table (desktop)
- [ ] Header bands in the sheet's order: Member Data · Customer · Sales ·
      Customer Data · First Contact · Virtual Sales · Meetings · Notes · Closing ·
      Comments
- [ ] Scrolling right keeps **Member Name** and **Customer Name** in place
- [ ] The IGT table has a **Product** column (GTa teal, GTe orange); IGV doesn't
- [ ] An unvalidated row is greyed; its tracking cells are dimmed and can't be
      clicked; hovering says it's locked until validated
- [ ] Customer name, Field, Product, Address, Phones, Emails **can** be edited
      on an unvalidated lead
- [ ] Several phones show the first one and **+1**; hovering lists them all
- [ ] Renaming a lead to a name close to another lead's shows the
      "Similar name found" warning with **Continue anyway**
- [ ] Changing a phone to one another lead has is refused with the
      "already exists in …, owned by …" message, and the old value comes back

### Once validated
- [ ] The row turns normal and shows **✓ Validated**; hovering it says who
      validated it and when
- [ ] Ticking **Cold Call** fills **First Contact Date**; the box can't be
      unticked afterwards
- [ ] **Cold Email** / **Contacted via LinkedIn** tick and untick freely and
      don't touch First Contact Date
- [ ] **Meeting Dates**: add dates from the popover; **Nb of Meetings** follows
      the count; removing a date lowers it; the same day twice counts once
- [ ] Status, Important Note and Closing Status are pastel pills
- [ ] Choosing a **Closing Status** fills **Closing Date**; choosing another one
      later does **not** change the date
- [ ] Choosing **Closed won** asks *how many openings*; Cancel leaves the status
      as it was; a number saves both
- [ ] Clearing the openings on a Closed won lead is refused
- [ ] Editing the name or a phone keeps the lead validated
- [ ] Un-validating keeps every value but greys and locks the tracking cells
      again

### Comments
- [ ] **View comments** opens the side panel; you can post as the owner
- [ ] The count bubble on the row goes up after posting
- [ ] Enter sends, Shift+Enter adds a new line

### Filters & paging
- [ ] Search finds a lead by name, by part of a phone number, and by email
- [ ] Status, Field and Validation filters narrow the list and show in the URL;
      ✕ clears them
- [ ] Refreshing the page keeps you signed in and keeps the filters

### Mobile (narrow the window below ~768px)
- [ ] Each lead is a card: name, field (+ product on IGT), date added, status pill
- [ ] The chevron opens the details; unvalidated leads show the lock note and
      dimmed tracking fields
- [ ] Every edit that works in the table works in the card
- [ ] Validation badge and **Comments** sit at the bottom of each card

---

## Step 3: department CRMs, reassigning, deleting

You'll want: an IGV member with a few leads, an IGV team leader, the IGV VP,
a BD manager, and the LCP. To test reassignment, disable a member from
**Members** (VP) once they have leads.

### Team CRM (TL, VP, LCP, Admin)
- [ ] The sidebar entry is called **Team CRM** (not "Department CRM"); only one
      of My CRM / Team CRM is highlighted at a time
- [ ] It opens with **Viewing member:** and an empty dropdown, and a "Pick a
      member" message
- [ ] The dropdown lists, with each person's position beside the name:
  - [ ] **Admin / LCP:** the VP, the team leaders and the members
  - [ ] **VP:** the team leaders and the members
  - [ ] **TL:** the team leaders and the members (not themselves)
  - [ ] anyone who **left** but still has leads, at the end, tagged **Left**
- [ ] Picking a name shows their CRM and the number of leads, plus the filters:
      search, status, field, validation, **address**
- [ ] There is **no Member Name column** (also gone from My CRM)
- [ ] Switching to another member clears the filters
- [ ] Refreshing keeps the chosen member (it's in the URL)
- [ ] Other people's leads are read-only, but **View comments** works and you
      can post
- [ ] Typing **/crm/igt** as an IGV TL sends you back to your home page; a
      member typing /crm/igv is sent back to My CRM
- [ ] **LCP:** switching department in the sidebar opens that department's
      Team CRM (BD → BD dashboard)

### Validating
- [ ] **VP** (own department) and **LCP**: a validation checkbox on the
      member's leads and a **Waiting for validation** card for that member;
      clicking the card shows only those leads, clicking again shows all
- [ ] **Admin** and **TL**: no checkbox, no card
- [ ] Ticking validates (row turns normal, count drops); unticking greys it
      again and nothing is lost

### BD's IGV CRM / IGT CRM (unchanged review view)
- [ ] BD manager sees **every** lead of the department at once, with the
      **Member Name** column, an **All members** filter (with **Left the team
      (N)**), and the department's **Waiting for validation** card
- [ ] Every lead has a validation checkbox; nothing else is editable

### Address filter
- [ ] My CRM and Team CRM both have **All addresses**; picking a place shows
      only leads at that place

### Reassigning (someone left)
- [ ] Disable a member who has leads (Members page). In Team CRM pick them
      (tagged **Left**): a **Reassign their leads** button appears for the TL
      and VP of that department, not for the LCP / Admin
- [ ] In BD's view their rows just say **Left**
- [ ] **Reassign their leads** opens a dialog: pick an active member of the
      department
- [ ] **Move all N of …'s leads** is ticked by default and moves every one of
      them; unticked moves just this lead
- [ ] Moving all of them switches the view to the new owner
- [ ] After moving, the leads show the new owner, keep their validation,
      tracking and comments, and appear in the new owner's **My CRM**, editable
- [ ] People from the other department are not offered

### Deleting (wrong department)
- [ ] In **My CRM**, hovering an **unvalidated** lead shows a bin icon next to
      the customer name; validated leads have none
- [ ] Deleting asks for confirmation, then the lead disappears
- [ ] Its phone/email can then be used to add the lead again (e.g. in the other
      department) without the "already exists" block
- [ ] Nobody else (TL, VP, BD) gets a bin icon on someone else's lead
- [ ] Mobile: **Delete** sits in the card's bottom bar for the same leads

---

## Step 4: dashboards

Best with a few leads in different states (some validated, cold calls,
meetings, a Closed won with openings, a Rejected one).

> After this update, **restart the API** (`npm run dev` in `backend/`): new
> columns were added to the database.

### Every dashboard
- [ ] **Period** dropdown top right: All time, Today, Yesterday, This week,
      This month, Last month, Last 3 months; a small spinner shows while
      figures refresh
- [ ] Five tiles: Leads (*Leads added* in a period), Cold calls, Meetings,
      Signed, Waiting validation (marked *now*: it never changes with the
      period). No Closed won tile
- [ ] **Sales Funnel** All time: All leads ≥ Contacted ≥ Interested ≥ Signed
- [ ] In a period it becomes **Activity in this period** (Added, First contact,
      Interested, Signed) and bars may go up as well as down
- [ ] **Conversion Rates**: contact, interest and signing rates; in a period a
      note says they can pass 100%
- [ ] **Status** and **Closings** rings, colours matching the CRM pills
      (Signed green, Rejected rose, Closed won green…)
- [ ] **Fields** and **Addresses** rings
- [ ] Editing a lead in the CRM (e.g. ticking Cold Call) shows up on the
      dashboard when you go back to it

### My Dashboard (member, TL, VP)
- [ ] Only your own leads
- [ ] Tick **Cold Call** on a validated lead, then pick **Today**: the Cold
      calls tile and the funnel's *First contact* go up

### Team Dashboard (TL, VP, LCP, Admin)
- [ ] Opens on **the whole team** (the whole department)
- [ ] **View stats for:** the same list as Team CRM; picking someone shows
      only their figures and the title becomes "<Name>'s Dashboard"
- [ ] ✕ next to the dropdown goes back to the whole team

### Global Dashboard (VP, LCP, Admin)
- [ ] Department-wide figures plus a **Member Leaderboard**, ranked by Cold
      calls by default; the dropdown switches to Meetings, Signed, Closed won,
      Openings, Leads
- [ ] A member who left shows as "(left)" in the leaderboard tooltip
- [ ] **LCP / Admin:** switching department in the sidebar changes the figures;
      choosing BD sends you to the BD dashboard

### BD Dashboard (BD, LCP, Admin)
- [ ] **Both / IGV / IGT** switch narrows everything
- [ ] Tiles: Waiting · IGV and Waiting · IGT (now), Validated, Signed
- [ ] **Validated per department** and **Validated per member** (who
      validated: BD managers, VPs, LCP)
- [ ] In a period, "Validated" counts validations made in it
- [ ] Un-validating a lead removes it from the validated counts
- [ ] Status and Closings rings for the leads in scope
- [ ] An IGV/IGT member, TL or VP typing /bd/dashboard is sent back home

---

## Step 5: EXPA (Applicants, Approved)

> Restart the API first (`npm run dev` in `backend/`). The 761 applications of
> the season are already imported. New-applicant emails need SMTP in
> `backend/.env` (see below); without it the sync still runs, it just sends
> nothing.

### Sidebar (no separate EXPA section)
- [ ] IGV / IGT member: **Applicants** under Personal, after My Dashboard
- [ ] TL, VP, LCP, Admin: **Applicants** and **Approved** under Department,
      after the dashboards
- [ ] BD sees neither; typing /applicants sends BD home

### Applicants
- [ ] Columns in the sheet's order (no Application Id): ID · Full Name · Home LC ·
      Home MC · Opp-id · Opportunity · Product · Opportunity Provider · Email ·
      Phone · Backgrounds ·
      Applied At · Experience end/start date · Status (no Date Approved)
- [ ] Only applications from **1 February 2026** on
- [ ] Experience start / end dates are filled for everyone (the slot's dates
      until EXPA sets the real ones at approval)
- [ ] IGV shows GV only; IGT shows GTa and GTe, with a product filter
- [ ] **Nobody approved or beyond** appears here (they're on Approved); the
      status filter doesn't offer Approved / Realised / Finished / Completed
- [ ] EP id and Opp-id open the person / opportunity on EXPA
- [ ] **CV** column (Applicants: with Email and Phone; Approved: next to EP
      ID; also on the mobile cards): **Open CV** opens the PDF in a new tab
- [ ] Search finds by name, EP id, application id, email, provider
- [ ] **Country** dropdown (with counts); choosing one shows an **LC**
      dropdown with that country's LCs only; changing country resets the LC
- [ ] IGV: **Project** dropdown (On the Map, Green Leaders, Global
      Classroom…); IGT: **Product** (GTa / GTe)
- [ ] **Approval date** range picker; the same filters on Approved
- [ ] Read-only for everyone
- [ ] LCP / Admin: switching IGV ↔ IGT switches the list

### Assigning & tracking applicants
- [ ] Applicants has a **Member** column: TLs / VP (and LCP / Admin) get the
      member dropdown; members see the chip only
- [ ] **Tracking** band at the end: Contacted · Process Group · Moral
      Interview · Technical Interview + Task (IGT) or Introduction Video (IGV)
      · Notes — read-only on Applicants
- [ ] Sidebar **My Applicants** (members, TLs, VPs): only the applicants
      assigned to you, until approval; you tick the boxes and write notes
- [ ] Ticks show on Applicants for the TL straight after
- [ ] Opportunity Provider sits right after Opportunity on both pages
- [ ] Contact (Email, Phone, CV) comes right after the applicant columns
- [ ] Tracking boxes show the "not allowed" cursor on rows not assigned to
      you; on your own rows you can tick them on Applicants too
- [ ] **Comments** on applicants (anyone who can see them, members too):
      "Comments (3)" in the last column ("Comments" when none), and a yellow
      triangle with the count in the name's top-left corner; same on Approved
- [ ] Once approved, the EP leaves My Applicants and appears on Approved with
      the same member

### Approved
- [ ] Columns: Full Name · Member · Status · EP ID · Approval Date · Home LC ·
      Home MC (with flag) · Opportunity · Product · Opportunity Provider ·
      Start · REA · Finish · Comp date · Comments
- [ ] Member is the chip with initials; **TL / VP** of the department get a
      dropdown (their department's members) with "Unassign"; "on <date>"
      shows under it
- [ ] **LCP / Admin** get the same dropdown, listing the selected
      department's members
- [ ] **View comments** opens the side panel; comment count updates
- [ ] Members typing /approved are sent home

### Sync & email
- [ ] In cron-job.org: `POST https://<api>/api/cron/sync-applications` every
      30 min, header `Authorization: Bearer <CRON_SECRET from backend/.env>`
- [ ] A new application on EXPA shows up within 30 minutes
- [ ] With SMTP set, the department's **TLs and VP** get the purple "New
      applicant" email (GV → IGV, GTa/GTe → IGT), with a link to EXPA and a
      note that it's already on the Applicants page
- [ ] An applicant who gets approved moves from Applicants to Approved at
      the next sync

### Dashboards
- [ ] Team (whole team) and Global show an **EXPA** section: Applicants,
      Approvals, Realisations, then Home MC and Home LC rings
- [ ] IGT also shows **Backgrounds**
- [ ] Not on one member's Team view (applications aren't tied to members)
- [ ] Periods apply: applicants by applied date, approvals by approval date

---

## Small changes (26 Nov)

- [ ] **LCP / Admin:** the sidebar shows **Requests** and **Members** for the
      department selected; approving / declining and editing members work
      there, as for that department's VP
- [ ] Pagination is always compact: `‹ 1 2 … 8 ›` (all numbers only up to 3 pages)
- [ ] Mobile cards: larger name, sub-line, section labels and rows
- [ ] Filter bars (CRMs, Applicants, Approved) look like the outgoing app's:
      search with small rounded corners; on a phone a filter icon opens a
      bottom sheet with each filter full width, and a dot on the icon when
      any filter is set

---

## Manual applicants (offline process)

- [ ] Sidebar **Manual Applicants** (members under Personal, TL / VP / LCP /
      Admin under Department)
- [ ] TL / VP: **Add applicant** — full name (required), phone, email, CV link,
      IR group (LC, with suggestions), opportunity, product (IGT: GTa / GTe,
      required), member; **Edit** and **Delete** on each row
- [ ] Members see the list but cannot add, edit or delete
- [ ] The assigned member tracks them (same boxes as Applicants) and they show
      on that member's **My Applicants** with status **Offline**
- [ ] Comments work as on Applicants
- [ ] **Link applicant** (dark grey, on the Applicants search row): choose the
      EP by name (search), then the manual applicant by name, then **Link**
- [ ] Manual Applicants: search, a **Waiting to apply / Linked** dropdown and
      **Add applicant** on one row
- [ ] Applicants: the date filter is **Applied date** (when they applied);
      Approved keeps **Approval date**
- [ ] After linking: the EP on Applicants has the manual applicant's member
      and ticks; the manual one moves to the **Linked** tab; comments from both
      show on the EP
- [ ] Link the wrong person, then link the same EP to the right one: the wrong
      one goes back to "Waiting to apply"
- [ ] **Unlink** (Linked tab) puts both back as they were
- [ ] A linked manual applicant cannot be deleted
- [ ] Signing in to the EPs Tracking Tool no longer signs you out of ICX Hub
      (and the other way round)

## Test accounts (`npm run test-data:seed` in backend/, API running)

All accounts: `test.<name>@example.com`, password `IcxTest-2026`. Remove with `npm run test-data:remove`.

- [ ] Log in as **amira** (IGV member): My CRM shows 3 leads; add a lead with phone `98 111 222` → blocked (owned by Amira); name "Ecole Al Amal" → duplicate warning
- [ ] **yasmine**: add a new lead → appears unvalidated; tracking locked until validated
- [ ] **youssef** / **salma** (BD managers) or **hela** (VP BD): BD review → validate a lead; yasmine can now track it
- [ ] **sami** (TL IGV): Team CRM → pick Amira / Omar; comment on a lead
- [ ] **ines** (VP IGV): Team CRM → Karim (left) → reassign his 2 leads to someone
- [ ] **ines** / **sami**: Applicants → assign an applicant to a member; mail is skipped until SMTP is set
- [ ] **amira**: My Applicants → 4 (3 EXPA + Lina manual); tick tracking, add notes and comments
- [ ] **sami**: Manual Applicants → add one; Applicants → Link applicant → link it to an EP; Linked tab → Unlink
- [ ] **nour** (IGT member): GT tracking shows technical interview + task, no intro video
- [ ] **firas** (LCP) and **ines**: Requests → approve **mohamed** (IGV) / **asma** (IGT)
- [ ] Dashboards: My / Team / Global / BD show the seeded numbers across periods
- [ ] `npm run test-data:remove` → all test users, leads, manual applicants gone; EXPA applicants unassigned

## My CRM: Add lead in the filter row

- [ ] My CRM: "Add lead" sits at the right of the search/filters row (black, same size as Link applicant); opens the add dialog
- [ ] Mobile: the button stays next to the Filters button

## Address / IR group suggestions

- [ ] Add lead → Address: focusing shows a styled list of places (not the dark browser popup); typing filters it; picking one fills the field; any typed address still saves
- [ ] Add manual applicant → IR group: the list floats over the fields below; the dialog does not grow

## Mobile forms and filter row

- [ ] Phone: Add lead / Add manual applicant fields use the smaller text; focusing a field on iPhone does not zoom the page
- [ ] Phone: Manual Applicants and Applicants keep search, filters button and Add applicant / Link applicant on one row, like My CRM

## Repeated phone / email in one lead

- [ ] Add lead: type the same phone twice (also "98 111 222" vs "98111222") → "This number is already added" under the second; Add lead stays disabled until fixed
- [ ] Same for emails, ignoring case → "This email is already added"
- [ ] Table phone/email popover: a repeat shows the same message and Save is disabled

## Phone cards: every phone and email

- [ ] Phone width, My CRM card with 2 phones and 2 emails: each on its own line with its own copy button, label on the first, no divider between them
- [ ] Tapping any of them opens the editor with the whole list; a lead with none shows "Add phone…" / "Add email…"

## Duplicate contact message

- [ ] Add lead with a phone already used → one plain red line under the fields: This phone number already belongs to "<lead>" (<owner>, <dept>). No box or background

## Duplicate message wording

- [ ] As amira, add a lead with her own phone 98 111 222 → "This lead already exists in your CRM."
- [ ] As yasmine, same phone → "This lead belongs to Amira Haddad in IGV Department."
- [ ] Same messages when adding the number to an existing lead from the table

## Shared contacts: warn, then allow

- [ ] As yasmine, add a lead with phone 98 111 222 (Amira's) → amber line "This lead belongs to Amira Haddad in IGV Department." and the button becomes "Add anyway"; clicking it saves the lead
- [ ] As amira, same phone → "This lead already exists in your CRM." → Add anyway works
- [ ] Name close to an existing lead → one plain line "A similar lead, “…”, belongs to … in … Department." (no box) → Add anyway
- [ ] Editing any field after a warning clears it and the button goes back to "Add lead"
- [ ] Table / phone card: add another lead's number in the phone editor → amber line + "Save anyway"; Save anyway saves it

## VP leads: tracking open without validation

- [ ] As ines (VP IGV), Add lead → dialog says "You can track it straight away"; the new lead is not greyed and its tracking cells work
- [ ] It still shows "Waiting" for validation; youssef (BD) can validate it
- [ ] As yasmine (member), a new lead stays greyed and locked until validated

## Name edit tooltip

- [ ] My CRM: hover a customer name, click to edit, then click outside → no floating copy of the name left behind

## Leads contacted badge

- [ ] My CRM (amira): top right "LEADS CONTACTED 2/3" with a bar; ticking a cold call on an uncontacted, validated lead moves it to 3/3
- [ ] Filters change the count (e.g. status filter)
- [ ] Team CRM: after picking a member, the badge shows their numbers (next to the Waiting card for the VP/LCP)

## Delete lead dialog

- [ ] Delete lead → title "Delete “name”?" and one short line "This can’t be undone."

## VP leads skip validation

- [ ] As ines (VP): My CRM has no "Suspect validation" column and no validation filter
- [ ] As youssef (BD): the VP's lead shows "—" for validation, cannot be validated, but can be commented on; it is not in the Waiting count
- [ ] Team CRM (LCP picks the VP): no validation column/filter, no Waiting card
- [ ] Delete manual applicant → one short line "This can’t be undone."

## Closing status options

- [ ] Closing status dropdown shows only Closed won, Closed lost, Closing without continuing the process

## Lead comments look like applicant comments

- [ ] CRM table: a lead with comments has the amber corner with the count on its name; Comments column shows "Comments (n)" (underlined), opens the thread
- [ ] Phone card: footer shows "Comments (n)"
- [ ] Applicants / Approved / Manual still show their corners and links

## Profile phone number

- [ ] Profile shows "Phone number" with your current number; only digits, max 8; fewer than 8 → "Phone number must be exactly 8 digits"; Save changes keeps it after reload

## Error and warning text

- [ ] Form errors (sign-up, login, OTP, profile, add lead, manual applicant) are red and a bit larger than before
- [ ] Duplicate warnings in Add lead and the phone/email editor are red too (still with Add anyway / Save anyway)

## Specific duplicate messages

- [ ] amira, phone 98 111 222 + new name → "A lead with the same phone number already exists in your CRM."
- [ ] amira, name "Café Délice" + its phone → "This lead already exists in your CRM."
- [ ] yasmine, same phone + email → "A lead with the same phone number and email exists in Amira Haddad’s CRM (Member, IGV)."
- [ ] yasmine, "cafe delice" + its phone → "This lead already exists in Amira Haddad’s CRM (Member, IGV)."
- [ ] yasmine, name "Cafe Delices" only → "A lead with a similar name exists in …"

## Small UI fixes

- [ ] Tracking checkboxes you can tick show a pointer cursor; locked ones the not-allowed cursor
- [ ] Member chips on Applicants / Approved no longer show "on <date>"
- [ ] My Applicants status filter has "Offline" (shows manual applicants)
- [ ] Sidebar Personal: My CRM, My Applicants, My Dashboard

## Members see Approved EPs (read-only)

- [ ] As amira (member): sidebar shows Approved EPs; the page lists IGV approved EPs with all filters
- [ ] No assign dropdown (member chip only); the comments sheet shows the thread but no box to write
- [ ] /approved still works for TLs, VPs, LCP, Admin as before

## Phone cards: validation at the top

- [ ] Phone width CRM: a lead card shows Waiting / Validated next to the status badge at the top; validators can still tap it; the footer keeps Delete and Comments on the right

## Same lead is refused

- [ ] As amira, add "cafe délice" with phone 98 111 222 → red "This lead already exists in your CRM."; Add lead is disabled (no Add anyway); editing a field clears it
- [ ] As yasmine, "Café Delice" + contact@cafedelice.tn → "This lead already exists in Amira Haddad’s CRM (Member, IGV)." and blocked
- [ ] Same phone with a different name → still a warning with Add anyway
- [ ] Renaming a lead in the table to the name of another lead that shares its phone → refused with the same message

## Members: My Applicants only

- [ ] As amira (member): sidebar Personal = My CRM, My Applicants, My Dashboard, Approved EPs; no Applicants / Manual Applicants
- [ ] Typing /applicants or /manual-applicants sends a member home
- [ ] My Applicants still loads with its filters; tracking and comments on own applicants work

## Validation display, Waiting card, BD department dropdown

- [ ] Suspect validation shows True (green) / False (amber) for people who cannot tick it; validators still get the checkbox
- [ ] Team CRM (VP/LCP) and BD review: "WAITING FOR VALIDATION 5/12" with an amber bar; clicking filters to the waiting ones and back
- [ ] BD Dashboard: department is a dropdown (Both / IGV / IGT)

## Bulk reassign from a leaver’s CRM; BD "Leads validated"

- [ ] As ines (VP IGV) or sami/leila (TL): Team CRM → pick Karim (left) → a tick column on the left and a black "Reassign" button in the search row (disabled until something is ticked)
- [ ] Tick one or both leads (header box ticks the whole page) → Reassign (n) → choose a member → Reassign: toast "n leads moved to …", they disappear from Karim’s CRM and show in the new owner’s
- [ ] Phone width: each card has a "Select" tick box in its footer
- [ ] Team CRM of an active member: no tick column, no Reassign button
- [ ] BD review: card reads "LEADS VALIDATED 8/12" with a blue bar; clicking still shows the waiting ones

## Reassign for LCP/Admin; small tweaks

- [ ] As firas (LCP) or your Admin: Team CRM → Karim (left) → tick column and "Reassign" (no icon) appear and work
- [ ] LCP/Admin sidebar Departments: "Business Development" has no icon (name still lines up with IGV/IGT); collapsed shows "BD"

## Member pickers: names only

- [ ] Team Dashboard and Team CRM member dropdowns show names only (no VP / TL / Member); a leaver still shows the "Left" badge

## Dashboards in the EPs layout

- [ ] Global (IGV/IGT): stat cards → Member Leaderboard and EXPA Trends side by side → funnel + conversion rates → breakdowns → EXPA cards (Applicants, Approvals, Realisations, Countries, LCs; no "EXPA" title) → Home MC / Home LC (+ Backgrounds for IGT)
- [ ] Each EXPA breakdown has an Applicants / Approvals dropdown; switching changes the chart and its subtitle
- [ ] EXPA Trends: "Last 12 weeks, per week" by default; a long period switches to months
- [ ] Team Dashboard: empty with "Pick a member above" until someone is picked; then their stats

## Chart hover

- [ ] Hovering a bar (Leaderboard, Sales Funnel) shows the same light grey band as the EPs Tracking Tool, no border

## BD keeps a sales CRM

- [ ] Log in as a BD manager or the BD VP: sidebar shows Personal → My CRM, My Dashboard (no My Applicants, no Approved EPs), then Review as before
- [ ] Add lead: no product field; dialog says "You can track it straight away"; tracking works immediately; no validation column or filter
- [ ] My Dashboard shows the BD person’s own figures
- [ ] IGV/IGT unchanged: products still required for IGT, leads still wait for validation

## BD Team CRM (LCP / Admin)

- [ ] As LCP or Admin, select BD in the sidebar: Review now starts with "Team CRM"
- [ ] Team CRM: pick the BD VP or a manager → their CRM, read-only, no product column, no validation column/filter, no Waiting card
- [ ] BD VP / managers do not get this Team CRM (they keep IGV CRM, IGT CRM, BD Dashboard)

## BD Team Dashboard (LCP/Admin); "Global Dashboard" for BD

- [ ] As LCP or Admin with BD selected: Review shows Team CRM, Team Dashboard, IGV CRM, IGT CRM, Global Dashboard
- [ ] Team Dashboard (BD): empty until you pick the VP or a manager, then their own figures
- [ ] BD users: the sidebar item and the page title read "Global Dashboard" (was "BD Dashboard")
- [ ] IGV/IGT: Team Dashboard for LCP/Admin unchanged
