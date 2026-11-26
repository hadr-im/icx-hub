import { ExpaApplication } from '../types/Application';

export interface IExpaClient {
  /*
    Our LC's incoming applications from the season start, applicants from
    our own LC left out. With `touchedSince`, only those EXPA has touched
    (last_interaction) since then — the sync's watermark.
  */
  fetchApplications(touchedSince: Date | null): Promise<ExpaApplication[]>;

  /** EXPA nationality ids → names, for the new-applicant email. */
  fetchNationalities(): Promise<Map<string, string>>;
}
