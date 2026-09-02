import type { ReactNode } from 'react'

export interface Column<T> {
  key: string
  header: string
  align?: 'left' | 'right'
  sortable?: boolean
  width?: string
  render: (row: T) => ReactNode
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  rowKey: (row: T) => string
  sortKey?: string
  sortDirection?: 'asc' | 'desc'
  onSort?: (key: string) => void
  className?: string
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  sortKey,
  sortDirection,
  onSort,
  className,
}: DataTableProps<T>) {
  const gridTemplateColumns = columns.map((column) => column.width ?? '1fr').join(' ')

  return (
    <div className={['border border-line', className].filter(Boolean).join(' ')}>
      <div
        className="font-marianne grid gap-4 bg-blue-primary px-[20px] py-[14px] text-sm font-medium tracking-[0.04em] text-white uppercase"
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
                <span aria-hidden="true" className="text-[10px]">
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
          className="font-marianne grid items-center gap-4 border-t border-line px-[20px] py-[16px] text-[15px] text-ink"
          style={{ gridTemplateColumns }}
        >
          {columns.map((column) => (
            <span
              key={column.key}
              className={column.align === 'right' ? 'text-right font-medium tabular-nums' : undefined}
            >
              {column.render(row)}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
