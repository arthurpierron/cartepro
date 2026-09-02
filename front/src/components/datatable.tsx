import type { ReactNode } from 'react'

export interface Column<T> {
  key: string
  header: string
  align?: 'left' | 'right'
  sortable?: boolean
  width?: string
  render: (row: T) => ReactNode
  // Vue carte (mobile) uniquement : affiche cette colonne pleine largeur, sans étiquette
  // au-dessus de la valeur — pour les actions (boutons) plutôt qu'une paire libellé/valeur.
  cardFullWidth?: boolean
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  rowKey: (row: T) => string
  sortKey?: string
  sortDirection?: 'asc' | 'desc'
  onSort?: (key: string) => void
  className?: string
  maxHeight?: string
}

// Au-delà de maxHeight, le tableau défile verticalement dans son propre cadre
// (en-tête collant) au lieu d'allonger indéfiniment la page.
export function DataTable<T>({
  columns,
  data,
  rowKey,
  sortKey,
  sortDirection,
  onSort,
  className,
  maxHeight = '28rem',
}: DataTableProps<T>) {
  const gridTemplateColumns = columns.map((column) => column.width ?? '1fr').join(' ')
  const [titleColumn, ...otherColumns] = columns
  const inlineFields = otherColumns.filter((column) => !column.cardFullWidth)
  const fullWidthFields = otherColumns.filter((column) => column.cardFullWidth)

  return (
    <div className={className}>
      {/* Cartes : en dessous de md, plus lisible qu'un tableau qui défile horizontalement sur mobile. */}
      <div className="flex flex-col gap-3 md:hidden">
        {data.map((row) => (
          <div key={rowKey(row)} className="font-marianne flex flex-col gap-3 border border-line bg-white p-4">
            <div className="text-base text-ink">{titleColumn.render(row)}</div>
            {inlineFields.map((column) => (
              <div key={column.key} className="flex items-center justify-between gap-4 border-t border-line pt-3">
                <span className="text-[0.8125rem] font-medium tracking-[0.04em] text-slate uppercase">
                  {column.header}
                </span>
                <span className="text-[0.9375rem] text-ink">{column.render(row)}</span>
              </div>
            ))}
            {fullWidthFields.map((column) => (
              <div key={column.key} className="border-t border-line pt-3">
                {column.render(row)}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Tableau : à partir de md, colonnes fixes avec défilement horizontal/vertical si besoin.
          `isolate` confine le z-index de l'en-tête collant à l'intérieur du tableau : il ne peut
          jamais passer au-dessus d'éléments extérieurs (ex. l'en-tête global du site) au scroll. */}
      <div className="isolate hidden overflow-auto border border-line md:block" style={{ maxHeight }}>
        <div
          className="font-marianne sticky top-0 z-10 grid w-max min-w-full gap-4 bg-blue-primary px-[1.25rem] py-[0.875rem] text-sm font-medium tracking-[0.04em] text-white uppercase"
          style={{ gridTemplateColumns }}
        >
          {columns.map((column) => (
            <span key={column.key} className={column.align === 'right' ? 'text-right' : undefined}>
              {column.sortable && onSort ? (
                <button
                  type="button"
                  onClick={() => onSort(column.key)}
                  className="font-marianne inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent text-sm font-medium tracking-[0.04em] text-white uppercase"
                >
                  {column.header}
                  <span aria-hidden="true" className="text-[0.625rem]">
                    {sortKey === column.key ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                  </span>
                </button>
              ) : (
                column.header
              )}
            </span>
          ))}
        </div>
        {data.map((row) => (
          <div
            key={rowKey(row)}
            className="font-marianne grid w-max min-w-full items-center gap-4 border-t border-line px-[1.25rem] py-[1rem] text-[0.9375rem] text-ink"
            style={{ gridTemplateColumns }}
          >
            {columns.map((column) => (
              <span key={column.key} className={column.align === 'right' ? 'text-right tabular-nums' : undefined}>
                {column.render(row)}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
