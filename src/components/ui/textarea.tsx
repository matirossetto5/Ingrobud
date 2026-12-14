import * as React from 'react'
import { cn } from '@/lib/utils'

/** Área de texto que crece con el contenido, para poder leer todo lo escrito. */
function Textarea({ className, value, ref, ...props }: React.ComponentProps<'textarea'>) {
  const innerRef = React.useRef<HTMLTextAreaElement | null>(null)

  React.useLayoutEffect(() => {
    const el = innerRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [value])

  return (
    <textarea
      ref={(el) => {
        innerRef.current = el
        if (typeof ref === 'function') ref(el)
        else if (ref) ref.current = el
      }}
      value={value}
      className={cn(
        'flex min-h-20 w-full resize-y overflow-hidden rounded-md border border-border bg-background px-3 py-2 text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
