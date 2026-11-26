import { IExpaClient } from '../../Domain/abstracts/IExpaClient';
import { Product } from '../../Domain/enums/Department';
import { ExpaApplication } from '../../Domain/types/Application';

/*
  EXPA's GraphQL API (gis-api.aiesec.org), for incoming applications.

  Mirrors the "ICX applicants" Google Sheets script it replaces: our LC's
  opportunities (opportunity_committee), from the season start, skipping
  people whose home LC is our own. Configured by env:

    EXPA_API_URL, EXPA_ACCESS_TOKEN   the endpoint and the token
    EXPA_LC_COMMITTEE_ID              our LC's committee id
    EXPA_APPLICATIONS_FROM            season start, YYYY-MM-DD (default 2026-02-01)

  EXPA allows about 250 requests an hour; a watermarked run is one or two.
*/

// Verified against the live API: GV = 7, GTa = 8, GTe = 9.
const PRODUCT_BY_PROGRAMME: Record<number, Product> = { 7: Product.GV, 8: Product.GTA, 9: Product.GTE };

const PER_PAGE = 500;

const APPLICATIONS_QUERY = `
  query IcxApplications($page: Int!, $perPage: Int!, $committee: Int!, $from: DateTime!, $touched: DateTime) {
    allOpportunityApplication(
      filters: {
        opportunity_committee: $committee
        created_at: { from: $from }
        last_interaction: { from: $touched }
      }
      pagination: { per_page: $perPage, page: $page }
    ) {
      paging { total_pages }
      data {
        id
        created_at
        updated_at
        date_approved
        date_realized
        experience_start_date
        experience_end_date
        current_status
        slot { start_date end_date }
        cv { url }
        person {
          id
          full_name
          email
          phone
          cv_url
          home_lc { id full_name }
          home_mc { full_name country_code }
          nationalities_ids
        }
        opportunity {
          id
          title
          organisation { name }
          programme { id }
          project { title }
          backgrounds { constant { name } }
        }
      }
    }
  }
`;

// Same query without the watermark filter: EXPA treats a null DateInput
// bound as an error rather than "no bound", so a full sweep omits it.
const APPLICATIONS_QUERY_FULL = APPLICATIONS_QUERY.replace('\n        last_interaction: { from: $touched }', '').replace(
  ', $touched: DateTime',
  '',
);

interface RawApplication {
  id: string | number;
  created_at: string;
  updated_at: string | null;
  date_approved: string | null;
  date_realized: string | null;
  experience_start_date: string | null;
  experience_end_date: string | null;
  current_status: string;
  slot: { start_date: string | null; end_date: string | null } | null;
  cv: { url: string | null } | null;
  person: {
    id: string | number;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    cv_url: string | null;
    home_lc: { id: string | number; full_name: string | null } | null;
    home_mc: { full_name: string | null; country_code: string | null } | null;
    nationalities_ids: (string | number)[] | null;
  } | null;
  opportunity: {
    id: string | number;
    title: string | null;
    organisation: { name: string | null } | null;
    programme: { id: string | number } | null;
    project: { title: string | null } | null;
    backgrounds: { constant: { name: string } | null }[] | null;
  } | null;
}

const date = (v: string | null | undefined): Date | null => (v ? new Date(v) : null);

// "On the Map [6 weeks]" → "On the Map": the project, not its length.
const projectName = (title: string | null | undefined): string | null =>
  title?.replace(/\s*\[[^\]]*\]\s*$/, '').trim() || null;

export class ExpaClient implements IExpaClient {
  private readonly url: string;
  private readonly token: string;
  private readonly committee: number;
  private readonly from: string;

  constructor() {
    const url = process.env['EXPA_API_URL'];
    const token = process.env['EXPA_ACCESS_TOKEN'];
    const committee = process.env['EXPA_LC_COMMITTEE_ID'];
    if (!url || !token || !committee) {
      throw new Error('EXPA_API_URL, EXPA_ACCESS_TOKEN and EXPA_LC_COMMITTEE_ID must be set');
    }
    this.url = url;
    this.token = token;
    this.committee = Number(committee);
    this.from = `${process.env['EXPA_APPLICATIONS_FROM'] ?? '2026-02-01'}T00:00:00Z`;
  }

  async fetchApplications(touchedSince: Date | null): Promise<ExpaApplication[]> {
    const out: ExpaApplication[] = [];
    let page = 1;
    let total = 1;
    while (page <= total) {
      const data = await this.request<{
        allOpportunityApplication: { paging: { total_pages: number }; data: RawApplication[] };
      }>(touchedSince ? APPLICATIONS_QUERY : APPLICATIONS_QUERY_FULL, {
        page,
        perPage: PER_PAGE,
        committee: this.committee,
        from: this.from,
        ...(touchedSince ? { touched: touchedSince.toISOString() } : {}),
      });
      const { paging, data: rows } = data.allOpportunityApplication;
      total = paging?.total_pages ?? 1;
      for (const raw of rows ?? []) {
        const app = this.map(raw);
        if (app) out.push(app);
      }
      page++;
    }
    return out;
  }

  async fetchNationalities(): Promise<Map<string, string>> {
    const data = await this.request<{ constants: { id: string | number; name: string; type_name: string }[] }>(
      'query Constants { constants { id name type_name } }',
      {},
    );
    return new Map(
      data.constants.filter((c) => c.type_name === 'nationality').map((c) => [String(c.id), c.name]),
    );
  }

  /*
    Normalises one application, or drops it: applicants from our own LC
    (they are not incoming exchanges), and opportunities in a programme we
    do not run.
  */
  private map(raw: RawApplication): ExpaApplication | null {
    const product = PRODUCT_BY_PROGRAMME[Number(raw.opportunity?.programme?.id)];
    if (!product || !raw.person) return null;
    const homeLcId = raw.person.home_lc?.id != null ? String(raw.person.home_lc.id) : null;
    if (homeLcId === String(this.committee)) return null;

    const fullName = raw.person.full_name?.trim() || '—';
    // EXPA renames an account it has deleted; the sheet showed those as withdrawn.
    const status = fullName.toLowerCase().includes('deleted') ? 'withdrawn' : (raw.current_status ?? '').toLowerCase();

    return {
      id: String(raw.id),
      product,
      personId: String(raw.person.id),
      fullName,
      email: raw.person.email || null,
      phone: raw.person.phone || null,
      // The CV sent with this application, else the one on the profile.
      cvUrl: raw.cv?.url || raw.person.cv_url || null,
      homeLcId,
      homeLc: raw.person.home_lc?.full_name || null,
      homeMc: raw.person.home_mc?.full_name || null,
      homeMcCountry: raw.person.home_mc?.country_code?.toUpperCase() || null,
      nationalityIds: (raw.person.nationalities_ids ?? []).map(String),
      opportunityId: raw.opportunity?.id != null ? String(raw.opportunity.id) : null,
      opportunityTitle: raw.opportunity?.title || null,
      organisation: raw.opportunity?.organisation?.name || null,
      project: product === Product.GV ? projectName(raw.opportunity?.project?.title) : null,
      backgrounds: (raw.opportunity?.backgrounds ?? []).map((b) => b.constant?.name).filter((n): n is string => !!n),
      status,
      appliedAt: new Date(raw.created_at),
      dateApproved: date(raw.date_approved),
      dateRealized: date(raw.date_realized),
      // EXPA dates the experience on approval; before that, the slot applied
      // for says when it would run.
      experienceStartDate: date(raw.experience_start_date) ?? date(raw.slot?.start_date),
      experienceEndDate: date(raw.experience_end_date) ?? date(raw.slot?.end_date),
      expaUpdatedAt: date(raw.updated_at),
    };
  }

  // One retry after a pause on rate limiting or a server error.
  private async request<T>(query: string, variables: Record<string, unknown>, attempt = 1): Promise<T> {
    const res = await fetch(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: this.token },
      body: JSON.stringify({ query, variables }),
    });
    if ((res.status === 429 || res.status >= 500) && attempt < 2) {
      await new Promise((r) => setTimeout(r, 3000));
      return this.request<T>(query, variables, attempt + 1);
    }
    const json = (await res.json().catch(() => null)) as { data?: T; errors?: { message: string }[] } | null;
    if (!res.ok || !json?.data) {
      const reason = json?.errors?.map((e) => e.message).join('; ') || `HTTP ${res.status}`;
      throw new Error(`EXPA request failed: ${reason}`);
    }
    return json.data;
  }
}
