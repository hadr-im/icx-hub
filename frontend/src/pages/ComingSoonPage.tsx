/*
  Stands in for a page that a later build step delivers (spec §14).

  The route, the guard and the sidebar entry are real; only the contents are
  not. Shipping the shell first means navigation and permissions can be
  checked for every role before there is anything behind them.
*/

import { Construction } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';

interface ComingSoonPageProps {
  title: string;
  subtitle?: string;
  // Which step of the build brings this page (spec §14).
  step: string;
}

export default function ComingSoonPage({ title, subtitle, step }: ComingSoonPageProps) {
  return (
    <div className="flex h-full flex-col">
      <PageHeader title={title} subtitle={subtitle} />
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
            <Construction size={22} className="text-muted-foreground" />
          </div>
          <h2 className="text-sm font-semibold">Coming in {step}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            This page is part of a later build step. The link works and the right people can see it.
          </p>
        </div>
      </div>
    </div>
  );
}
