import type { Dispatch, SetStateAction } from 'react';

/*
  Ticked leads, for reassigning a leaver's leads in bulk (as the EPs Tracking
  Tool's dispatch). Updated with functional setState, so a tick never works
  from a stale list.
*/
export interface LeadSelection {
  selectedIds: string[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
}
