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

### Who sees which CRM
- [ ] **TL / VP of IGV:** sidebar *Department CRM* opens **/crm/igv**, every
      IGV lead, with a **Member Name** for each
- [ ] Only **My CRM** *or* **Department CRM** is highlighted in the sidebar,
      never both
- [ ] They can edit **only their own** leads there; other members' leads are
      read-only, but **View comments** works and they can post
- [ ] Typing **/crm/igt** as an IGV TL sends you back to your home page
- [ ] **A member** typing /crm/igv is sent back to My CRM
- [ ] **BD manager:** IGV CRM and IGT CRM both open; every lead has a
      **validation checkbox**; nothing else is editable
- [ ] **VP IGV:** validation checkbox on IGV leads (not on their own)
- [ ] **LCP:** switching department in the sidebar opens that department's CRM
      (IGV → /crm/igv, IGT → /crm/igt, BD → BD dashboard); validation checkbox
      everywhere
- [ ] **Admin:** sees both CRMs, but **no** validation checkbox

### Validating from the department CRM
- [ ] BD / VP / LCP see a **Waiting for validation** card with the number;
      clicking it shows only those leads, clicking again shows all
- [ ] Ticking the checkbox validates: the row turns normal and the count drops
- [ ] Unticking un-validates: the row greys again, nothing is lost
- [ ] The owner's My CRM shows the change after a refresh

### Filters
- [ ] **All members** lists everyone with leads in the department, with their
      lead count; picking one shows only their leads
- [ ] Once someone has left, **Left the team (N)** appears at the top of that
      list and shows only leavers' leads

### Reassigning (someone left)
- [ ] Disable a member who has leads (Members page). In the department CRM
      their rows say **Left · Reassign** (TL / VP) or just **Left** (BD, LCP)
- [ ] **Reassign** opens a dialog: pick an active member of the department
- [ ] **Move all N of …'s leads** is ticked by default and moves every one of
      them; unticked moves just this lead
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
