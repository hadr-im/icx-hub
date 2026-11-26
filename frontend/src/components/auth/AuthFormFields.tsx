import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// Field (label + input slot + inline error message)
// Used by auth form pages to avoid repeating the same structure per field

interface FieldProps {
  id: string
  label: string
  error?: string
  children: React.ReactNode
}

export function Field({ id, label, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

// PasswordInput 

interface PasswordInputProps extends React.ComponentProps<'input'> {
  id: string
}

export function PasswordInput({ id, className, ...props }: PasswordInputProps) {
  const [show, setShow] = useState(false)

  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? 'text' : 'password'}
        className={`pr-10 ${className ?? ''}`}
        {...props}
      />
      <button
        type="button"
        aria-label={show ? 'Hide password' : 'Show password'}
        onClick={() => setShow((v) => !v)}
        className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground transition-colors"
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  )
}


// PhoneInput

/*
  A Tunisian mobile number: eight digits and nothing else.

  Anything that is not a digit is dropped as it is typed or pasted, and
  input stops at eight, so the field cannot hold a value the server would
  refuse. A paste of "+216 98 765 432" keeps the digits after the country
  code only when they fit; anything longer is cut to the first eight, and
  the length check under the field says so.

  Ours wins over any onChange passed in: the caller's handler (react-hook-form's
  register, or a plain setter) receives the cleaned value.
*/
export function PhoneInput({ onChange, ...props }: React.ComponentProps<'input'>) {
  return (
    <Input
      type="tel"
      inputMode="numeric"
      autoComplete="tel-national"
      placeholder="12345678"
      maxLength={8}
      {...props}
      onChange={(e) => {
        const digits = e.target.value.replace(/^\+?216/, '').replace(/\D/g, '').slice(0, 8)
        e.target.value = digits
        onChange?.(e)
      }}
    />
  )
}
