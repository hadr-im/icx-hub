// The period a dashboard covers; 'all' sends no dates.

import { useMemo, useState } from 'react';
import { windowForPreset, type DatePreset } from '@/components/dashboard/DateRangePresetFilter';

export function usePeriod() {
  const [period, setPeriod] = useState<DatePreset>('all');
  const window = useMemo(() => windowForPreset(period), [period]);
  return { period, setPeriod, window, isPeriod: period !== 'all' };
}
