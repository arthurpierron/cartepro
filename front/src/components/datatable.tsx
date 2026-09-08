import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from './button'

export interface Column<T> {
  key: string
  header: string
  align?: 'left' | 'right'
  sortable?: boolean
  width?: string
  render: (row: T) => ReactNode
  cardFullWidth?: boolean
}

export interface ServerPagination {
  page: number
  totalItems: number
  onPageChange: (page: number) => void
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  rowKey: (row: T) => string
  sortKey?: string
  sortDirection?: 'asc' | 'desc'
  onSort?: (key: string) => void
  className?: string
  pageSize?: number
  /**
   * When provided, `data` is assumed to already be just the current page's
   * rows (fetched from the back for that page only) — DataTable renders the
   * pagination footer from `totalItems` instead of slicing `data` itself.
   */
  pagination?: ServerPagination
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  sortKey,
  sortDirection,
  onSort,
  className,
  pageSize = 10,
  pagination,
}: DataTableProps<T>) {
  const [internalPage, setInternalPage] = useState(1)

  const [previousData, setPreviousData] = useState(data)
  if (!pagination && data !== previousData) {
    setPreviousData(data)
    setInternalPage(1)
  }

  const totalItems = pagination ? pagination.totalItems : data.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const currentPage = pagination ? pagination.page : Math.min(internalPage, totalPages)
  const setPage = pagination ? pagination.onPageChange : setInternalPage
  const start = (currentPage - 1) * pageSize
  const pageData = pagination ? data : data.slice(start, start + pageSize)

  const gridTemplateColumns = columns.map((column) => column.width ?? '1fr').join(' ')
  const [titleColumn, ...otherColumns] = columns
  const inlineFields = otherColumns.filter((column) => !column.cardFullWidth)
  const fullWidthFields = otherColumns.filter((column) => column.cardFullWidth)

  return (
    <div className={className}>
      <div className="flex flex-col gap-3 md:hidden">
        {pageData.map((row) => (
          <div key={rowKey(row)} className="font-sans flex flex-col gap-3 border border-line bg-white p-4">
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

      <div className="hidden overflow-x-auto border border-line md:block">
        <div
          className="font-sans grid w-max min-w-full gap-4 bg-blue-primary px-[1.25rem] py-[0.875rem] text-sm font-medium tracking-[0.04em] text-white uppercase"
          style={{ gridTemplateColumns }}
        >
          {columns.map((column) => (
            <span key={column.key} className={column.align === 'right' ? 'text-right' : undefined}>
              {column.sortable && onSort ? (
                <button
                  type="button"
                  onClick={() => onSort(column.key)}
                  className="font-sans inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent text-sm font-medium tracking-[0.04em] text-white uppercase"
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
        {pageData.map((row) => (
          <div
            key={rowKey(row)}
            className="font-sans grid w-max min-w-full items-center gap-4 border-t border-line px-[1.25rem] py-[1rem] text-[0.9375rem] text-ink"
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

      {totalPages > 1 && (
        <div className="font-sans mt-3 flex flex-wrap items-center justify-between gap-3 text-[0.8125rem] text-slate">
          <span>
            {start + 1}–{Math.min(start + pageSize, totalItems)} sur {totalItems}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="tertiary"
              size="xs"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              Précédent
            </Button>
            <span className="tabular-nums">
              Page {currentPage} sur {totalPages}
            </span>
            <Button
              variant="tertiary"
              size="xs"
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              Suivant
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
