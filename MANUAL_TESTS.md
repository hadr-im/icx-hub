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
