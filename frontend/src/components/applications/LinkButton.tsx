import { Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

// "Link applicant": the app's black primary button, like "Add applicant".
export function LinkButton({ onClick }: { onClick: () => void }) {
  return (
    <Button onClick={onClick} className="h-8 gap-1.5 text-xs">
      <Link2 size={14} /> Link applicant
    </Button>
  );
}
