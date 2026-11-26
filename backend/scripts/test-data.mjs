/*
  Test accounts and data for trying ICX Hub by hand.

    npm run test-data:seed     create everything (the API must be running)
    npm run test-data:remove   delete everything this script created

  Every account's email is test.<name>@example.com and they all share one
  password (printed at the end of a seed). The API is used for leads, so
  they follow the app's own rules (duplicates, validation, auto dates).

  Careful: this writes to the database in backend/.env. The test VPs and the
  test LCP hold those single-holder posts until removed, so run `remove`
  before real people sign up for them.
*/
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const API = process.env.TEST_DATA_API ?? 'http://localhost:4000/api';
const PASSWORD = 'IcxTest-2026';
const DOMAIN = '@example.com';
const email = (handle) => `test.${handle}${DOMAIN}`;
const db = new PrismaClient();

// handle, full name, role, department, team leader handle
const PEOPLE = [
  ['ines', 'Ines Ben Salah', 'VP', 'igv'],
  ['sami', 'Sami Trabelsi', 'TEAM_LEADER', 'igv'],
  ['leila', 'Leila Gharbi', 'TEAM_LEADER', 'igv'],
  ['amira', 'Amira Haddad', 'MEMBER', 'igv', 'sami'],
  ['omar', 'Omar Jaziri', 'MEMBER', 'igv', 'sami'],
  ['yasmine', 'Yasmine Ben Ali', 'MEMBER', 'igv', 'leila'],
  ['karim', 'Karim Mansour', 'MEMBER', 'igv', 'leila'], // leaves: disabled after seeding
  ['mehdi', 'Mehdi Khelifi', 'VP', 'igt'],
  ['rania', 'Rania Ayari', 'TEAM_LEADER', 'igt'],
  ['nour', 'Nour Hamdi', 'MEMBER', 'igt', 'rania'],
  ['ahmed', 'Ahmed Saidi', 'MEMBER', 'igt', 'rania'],
  ['hela', 'Hela Mbarek', 'VP', 'bd'],
  ['youssef', 'Youssef Kammoun', 'TEAM_LEADER', 'bd'], // "Manager" in BD
  ['salma', 'Salma Dridi', 'TEAM_LEADER', 'bd'],
  ['firas', 'Firas Jebali', 'LCP', 'igv'],
];

// Sign-up requests waiting for their VP.
const PENDING = [
  ['mohamed', 'Mohamed Pending', 'MEMBER', 'igv', 'sami'],
  ['asma', 'Asma Pending', 'MEMBER', 'igt', 'rania'],
];

/*
  Leads: owner, then the lead, then what happens to it.
    validate  who validates it (BD manager or the VP)
    patch     tracking, once validated
    comment   [author, text]
    daysAgo   when it was "added", for the dashboards' periods
*/
const LEADS = [
  ['amira', { customerName: 'Café Délice', field: 'STORE', address: 'Sahloul', phones: ['98 111 222'], emails: ['contact@cafedelice.tn'] },
    { validate: 'youssef', daysAgo: 24, patch: { coldCall: true, status: 'SIGNED', meetingDates: [-20, -12], meetingsOutput: 'Two interns for the summer', closingStatus: 'CLOSED_WON', openings: 2 }, comment: ['sami', 'Great close, follow the contract'] }],
  ['amira', { customerName: 'École Al Amal', field: 'SCHOOL', address: 'Khezema', phones: ['98 111 333'] },
    { validate: 'ines', daysAgo: 15, patch: { coldCall: true, coldEmail: true, status: 'INTERESTED', meetingDates: [-5], importantNote: 'UNSURE_NEEDS_ANOTHER_MEETING' } }],
  ['amira', { customerName: 'Sahloul Fitness', field: 'GYM', address: 'Sahloul', phones: ['98 111 444'] }, { daysAgo: 3 }],
  ['omar', { customerName: 'Pixel Agency', field: 'AGENCY', address: 'Sousse Ville', emails: ['hello@pixel.tn'] },
    { validate: 'youssef', daysAgo: 18, patch: { linkedin: true, status: 'CONTACTED', closingStatus: 'FORM_SENT' } }],
  ['omar', { customerName: 'Green Earth NGO', field: 'NGO', address: 'Kalaa Kebira', phones: ['98 222 111'] },
    { validate: 'salma', daysAgo: 30, patch: { coldCall: true, status: 'REJECTED', importantNote: 'NO_BUDGET', closingStatus: 'CLOSED_LOST' } }],
  ['omar', { customerName: 'Startup Hub Sousse', field: 'STARTUP', address: 'Novation city', phones: ['98 222 333'] }, { daysAgo: 1 }],
  ['yasmine', { customerName: 'Centre Horizon', field: 'TRAINING_CENTER', address: 'Msaken', phones: ['98 333 111'], emails: ['info@horizon.tn'] },
    { validate: 'ines', daysAgo: 10, patch: { coldCall: true, status: 'CONTACTED', meetingDates: [-2] }, comment: ['leila', 'Push for a meeting this week'] }],
  ['yasmine', { customerName: 'Art Club Jawhra', field: 'ART_CLUB', address: 'Jawhra', phones: ['98 333 222'] }, { daysAgo: 6 }],
  ['karim', { customerName: 'Store Akouda', field: 'STORE', address: 'Akouda', phones: ['98 444 111'] },
    { validate: 'youssef', daysAgo: 40, patch: { coldCall: true, status: 'NEXT_SALES_PEAK' } }],
  ['karim', { customerName: 'Private University Sousse', field: 'PRIVATE_UNIVERSITY', address: 'Sousse Ville', phones: ['98 444 222'] }, { daysAgo: 35 }],
  ['sami', { customerName: 'Cultural Center Hergla', field: 'CULTURAL_CENTER', address: 'Hergla', phones: ['98 555 111'] },
    { validate: 'ines', daysAgo: 12, patch: { coldCall: true, status: 'INTERESTED', meetingDates: [-8, -1] } }],
  ['nour', { customerName: 'Tech Startup Sfax', field: 'STARTUP', product: 'GTA', phones: ['97 111 222'], emails: ['jobs@techsfax.tn'] },
    { validate: 'mehdi', daysAgo: 14, patch: { coldCall: true, status: 'SIGNED', closingStatus: 'CLOSED_WON', openings: 3, meetingDates: [-10] } }],
  ['nour', { customerName: 'English School Sousse', field: 'SCHOOL', product: 'GTE', phones: ['97 111 333'] },
    { validate: 'salma', daysAgo: 9, patch: { coldEmail: true, status: 'CONTACTED' } }],
  ['ahmed', { customerName: 'Marketing Agency Kantaoui', field: 'AGENCY', product: 'GTA', phones: ['97 222 111'] }, { daysAgo: 4 }],
  ['ahmed', { customerName: 'Language Center Msaken', field: 'TRAINING_CENTER', product: 'GTE', phones: ['97 222 222'] },
    { validate: 'youssef', daysAgo: 20, patch: { coldCall: true, status: 'INTERESTED', meetingDates: [-15] }, comment: ['rania', 'Ask for the budget'] }],
  ['rania', { customerName: 'Company Kalaa Seghira', field: 'COMPANY', product: 'GTA', address: 'Kalaa Seghira', phones: ['97 333 111'] }, { daysAgo: 2 }],
];

// Manual applicants (offline process): added by, product, details, member, tracking.
const MANUAL = [
  ['sami', 'igv', { fullName: 'Lina Offline', phone: '201001112233', homeLc: 'AIESEC in Alexandria', opportunityTitle: 'Global Classroom [4 weeks]', cvUrl: 'https://example.com/cv-lina.pdf' }, 'amira', { contacted: true, processGroup: true, moralInterview: true, notes: 'Met at the info session' }],
  ['sami', 'igv', { fullName: 'Tarek Offline', phone: '213555667788', homeLc: 'AIESEC in Oran', opportunityTitle: 'On the Map [6 weeks]' }, 'omar', { contacted: true }],
  ['rania', 'igt', { fullName: 'Sara Offline', phone: '212600112233', homeLc: 'AIESEC in Casablanca', opportunityTitle: 'Marketing intern', product: 'GTA' }, 'nour', { contacted: true, technicalInterview: true }],
];

// Real EXPA applicants (currently unassigned) handed to test members.
const ASSIGN = [['amira', 'igv', 3], ['omar', 'igv', 2], ['nour', 'igt', 2]];

// ─────────────────────────────────────────────────────────────────────────────

const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

async function call(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${json?.message ?? ''}`);
  return json;
}

const tokens = {};
async function login(handle) {
  tokens[handle] ??= (await call('POST', '/auth/login', { email: email(handle), password: PASSWORD })).accessToken;
  return tokens[handle];
}

async function testUserIds() {
  const users = await db.user.findMany({
    where: { email: { startsWith: 'test.', endsWith: DOMAIN } },
    select: { id: true },
  });
  return users.map((u) => u.id);
}

async function remove() {
  const ids = await testUserIds();
  if (!ids.length) return console.log('No test data to remove.');

  // Manual applicants they added: unlink first, restoring the EXPA applicant.
  const manual = await db.application.findMany({ where: { manual: true, addedById: { in: ids } } });
  for (const m of manual.filter((x) => x.linkedToId)) {
    const expa = await db.application.findUnique({ where: { id: m.linkedToId } });
    const pre = expa?.preLinkState;
    await db.application.update({ where: { id: m.id }, data: { linkedToId: null } });
    if (expa) {
      await db.application.update({
        where: { id: expa.id },
        data: {
          preLinkState: null,
          ...(pre ? { assignedMemberId: pre.assignedMemberId, assignedAt: pre.assignedAt ? new Date(pre.assignedAt) : null, ...pre.tracking } : {}),
        },
      });
    }
  }
  await db.applicationComment.deleteMany({ where: { authorId: { in: ids } } });
  const m = await db.application.deleteMany({ where: { manual: true, addedById: { in: ids } } });

  // Real applicants they followed go back to unassigned, untracked.
  const a = await db.application.updateMany({
    where: { assignedMemberId: { in: ids } },
    data: { assignedMemberId: null, assignedAt: null, contacted: false, processGroup: false, moralInterview: false, technicalInterview: false, task: false, introVideo: false, notes: null },
  });

  await db.leadComment.deleteMany({ where: { authorId: { in: ids } } });
  await db.lead.updateMany({ where: { validatedById: { in: ids } }, data: { validatedById: null } });
  const l = await db.lead.deleteMany({ where: { ownerId: { in: ids } } });
  await db.user.updateMany({ where: { reviewedById: { in: ids } }, data: { reviewedById: null } });
  await db.user.updateMany({ where: { teamLeaderId: { in: ids } }, data: { teamLeaderId: null } });
  await db.refreshToken.deleteMany({ where: { userId: { in: ids } } });
  await db.passwordResetOtp.deleteMany({ where: { userId: { in: ids } } }).catch(() => {});
  const u = await db.user.deleteMany({ where: { id: { in: ids } } });
  console.log(`Removed ${u.count} test accounts, ${l.count} leads, ${m.count} manual applicants; ${a.count} applicants unassigned.`);
}

async function seed() {
  await call('GET', '/health');
  if ((await testUserIds()).length) {
    console.log('Test data already exists — removing it first.');
    await remove();
  }
  // Seats the test accounts would take.
  for (const [handle, , role, dept] of PEOPLE.filter((p) => p[2] === 'VP' || p[2] === 'LCP')) {
    const taken = await db.user.count({ where: { role, status: 'ACTIVE', ...(role === 'VP' ? { departmentId: `dpt-${dept}` } : {}) } });
    if (taken) throw new Error(`The ${role}${role === 'VP' ? ' ' + dept.toUpperCase() : ''} post is held by a real account; drop "${handle}" from PEOPLE first.`);
  }

  const hash = await bcrypt.hash(PASSWORD, 10);
  const id = {};
  let phone = 50100000;
  for (const [handle, fullName, role, dept, tl] of PEOPLE) {
    const u = await db.user.create({
      data: {
        email: email(handle), passwordHash: hash, fullName, role, status: 'ACTIVE', phone: String(phone++),
        departmentId: `dpt-${dept}`, teamLeaderId: tl ? id[tl] : null,
        requestedRole: role, requestedDepartmentId: `dpt-${dept}`,
      },
    });
    id[handle] = u.id;
  }
  for (const [handle, fullName, role, dept, tl] of PENDING) {
    await db.user.create({
      data: {
        email: email(handle), passwordHash: hash, fullName, role: 'MEMBER', status: 'PENDING', phone: String(phone++),
        requestedRole: role, requestedDepartmentId: `dpt-${dept}`, requestedTeamLeaderId: tl ? id[tl] : null,
      },
    });
  }
  console.log(`Accounts: ${PEOPLE.length} active, ${PENDING.length} waiting for approval.`);

  // Leads through the API.
  let leads = 0;
  for (const [owner, lead, plan] of LEADS) {
    const created = await call('POST', '/leads', lead, await login(owner));
    leads++;
    if (plan.validate) await call('PUT', `/leads/${created.id}/validation`, { validated: true }, await login(plan.validate));
    if (plan.patch) {
      const p = { ...plan.patch };
      if (p.meetingDates) p.meetingDates = p.meetingDates.map(day);
      await call('PATCH', `/leads/${created.id}`, p, await login(owner));
    }
    if (plan.comment) await call('POST', `/leads/${created.id}/comments`, { body: plan.comment[1] }, await login(plan.comment[0]));
    // Spread the dates for the dashboards' periods.
    const added = new Date(Date.now() - plan.daysAgo * 864e5);
    const later = new Date(Math.min(Date.now(), added.getTime() + 2 * 864e5));
    const row = await db.lead.findUnique({ where: { id: created.id } });
    await db.lead.update({
      where: { id: created.id },
      data: {
        createdAt: added,
        ...(row.validatedAt ? { validatedAt: later } : {}),
        ...(row.firstContactAt ? { firstContactAt: later } : {}),
        ...(row.statusChangedAt ? { statusChangedAt: later } : {}),
        ...(row.coldEmailAt ? { coldEmailAt: later } : {}),
        ...(row.linkedinAt ? { linkedinAt: later } : {}),
        ...(row.closingDate ? { closingDate: later } : {}),
      },
    });
  }
  console.log(`Leads: ${leads}.`);

  // Karim leaves: his leads wait to be reassigned.
  await db.user.update({ where: { id: id.karim }, data: { isDisabled: true } });

  // Manual applicants, tracked by their member.
  for (const [by, dept, details, member, tracking] of MANUAL) {
    const m = await call('POST', `/applications/${dept}/manual`, { ...details, memberId: id[member] }, await login(by));
    await call('PATCH', `/applications/item/${m.id}/tracking`, tracking, await login(member));
  }
  console.log(`Manual applicants: ${MANUAL.length}.`);

  // Some real applicants to track.
  let assigned = 0;
  for (const [member, dept, n] of ASSIGN) {
    const apps = await db.application.findMany({
      where: { departmentId: `dpt-${dept}`, manual: false, assignedMemberId: null, status: { notIn: ['approved', 'realized', 'finished', 'completed'] } },
      orderBy: { appliedAt: 'desc' },
      skip: assigned,
      take: n,
    });
    for (const a of apps) {
      await db.application.update({ where: { id: a.id }, data: { assignedMemberId: id[member], assignedAt: new Date() } });
      assigned++;
    }
  }
  console.log(`Real applicants assigned to test members: ${assigned}.`);
  console.log(`\nDone. Every test account: test.<name>@example.com, password ${PASSWORD}`);
}

const cmd = process.argv[2];
try {
  if (cmd === 'seed') await seed();
  else if (cmd === 'remove') await remove();
  else console.log('Usage: node scripts/test-data.mjs seed | remove');
} catch (err) {
  console.error('Failed:', err.message);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
