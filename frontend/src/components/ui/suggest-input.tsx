/*
  A text field that suggests known values as you type while still taking
  anything typed. Drawn by the app, not the browser's datalist, whose popup
  cannot be styled. The list floats over what is below the field, so the
  dialog around it keeps its height.
*/
import { useState } from 'react';
import { Input } from '@/components/ui/input';

export function SuggestInput({
  id,
  value,
  onChange,
  suggestions,
  placeholder,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  suggestions: readonly string[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const q = value.trim().toLowerCase();
  const matches = suggestions.filter((s) => s.toLowerCase().includes(q) && s.toLowerCase() !== q);

  return (
    <div className="relative">
      <Input
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        autoComplete="off"
      />
      {open && matches.length > 0 && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border bg-popover py-1 shadow-md">
          {matches.map((m) => (
            <button
              key={m}
              type="button"
              // Before the input's blur closes the list.
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(m);
                setOpen(false);
              }}
              className="block w-full truncate px-3 py-2 text-left text-sm hover:bg-muted"
            >
              {m}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
