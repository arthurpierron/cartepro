// Génération CSV — même convention que le front (front/src/lib/csv.ts) :
// séparateur `;` (Excel FR), BOM UTF-8, fin de ligne CRLF.

function escapeCell(value: string | number): string {
    const text = String(value);
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(headers: string[], rows: (string | number)[][]): string {
    const content = [headers, ...rows].map((row) => row.map(escapeCell).join(";")).join("\r\n");
    return `﻿${content}`;
}
