import { Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

// "Link applicant": dark grey, so it sits beside the black primary actions
// without competing with them.
export function LinkButton({ onClick }: { onClick: () => void }) {
  return (
    <Button onClick={onClick} className="h-8 gap-1.5 bg-neutral-700 text-xs text-white hover:bg-neutral-800">
      <Link2 size={14} /> Link applicant
    </Button>
  );
}
