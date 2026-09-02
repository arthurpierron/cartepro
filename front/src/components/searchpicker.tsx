import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Input } from './input'

export interface SearchPickerProps<T> {
  open: boolean
  title: string
  items: T[]
  getKey: (item: T) => string
  matches: (item: T, query: string) => boolean
  renderItem: (item: T) => ReactNode
  onSelect: (item: T) => void
  onClose: () => void
  searchPlaceholder?: string
  emptyMessage?: string
}

export function SearchPicker<T>({
  open,
  title,
  items,
  getKey,
  matches,
  renderItem,
  onSelect,
  onClose,
  searchPlaceholder = 'Rechercher…',
  emptyMessage = 'Aucun résultat.',
}: SearchPickerProps<T>) {
  const [query, setQuery] = useState('')
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setQuery('')
  }

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const normalized = query.trim().toLowerCase()
  const filtered = normalized ? items.filter((item) => matches(item, normalized)) : items

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/50 p-4 pt-[10vh]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-picker-title"
        className="flex max-h-[70vh] w-full max-w-[32rem] flex-col gap-4 border border-line bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <span id="search-picker-title" className="font-marianne text-xl font-bold text-blue-deep">
          {title}
        </span>
        <Input
          label={searchPlaceholder}
          hideLabel
          placeholder={searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <div className="flex flex-col overflow-y-auto border border-line">
          {filtered.length > 0 ? (
            filtered.map((item) => (
              <button
                key={getKey(item)}
                type="button"
                onClick={() => onSelect(item)}
                className="font-marianne flex cursor-pointer flex-col items-start gap-0.5 border-b border-line px-4 py-3 text-left last:border-b-0 hover:bg-blue-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-copper"
              >
                {renderItem(item)}
              </button>
            ))
          ) : (
            <div className="p-4 text-center font-spectral text-base text-slate">{emptyMessage}</div>
          )}
        </div>
      </div>
    </div>
  )
}
