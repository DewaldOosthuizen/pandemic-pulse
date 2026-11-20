import FileSaver from 'file-saver';
import * as XLSX from 'xlsx-js-style';
import { Injectable } from '@angular/core';

import { getLogger } from '../../../../../config/loggerConfig';
import {
  ExportPrimitive,
  ExportRecord,
} from '../interfaces/export-record.interface';

const EXCEL_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8';
const EXCEL_EXTENSION = '.xlsx';

const CSV_TYPE = 'text/csv;charset=UTF-8';
const CSV_EXTENSION = '.csv';
const CSV_SEPARATOR = '|';
const TSV_SEPARATOR = '\t';
const log = getLogger('document-export.service.ts');

@Injectable({ providedIn: 'root' })
export class DocumentExportService {
  public exportAsExcelFile(json: ExportRecord[], excelFileName: string): void {
    if (!json.length) {
      return;
    }

    try {
      const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(json);
      const headers = Object.keys(json[0]);

      headers.forEach((header, index) => {
        const cellRef = XLSX.utils.encode_cell({ r: 0, c: index });
        if (!worksheet[cellRef]) {
          return;
        }

        worksheet[cellRef].s = {
          font: { bold: true, color: { rgb: '000000' } },
          fill: { fgColor: { rgb: 'E0E0E0' } },
          alignment: { horizontal: 'center' },
        };
      });

      worksheet['!cols'] = headers.map(() => ({ width: 20 }));

      const workbook: XLSX.WorkBook = {
        Sheets: { Data: worksheet },
        SheetNames: ['Data'],
      };

      const excelBuffer = this.writeWorkbook(workbook);

      this.saveAsExcelFile(excelBuffer, excelFileName);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      log.error(() => `Failed to create Excel export: ${errorMessage}`);
      this.exportAsCSVFileFallback(json, excelFileName);
    }
  }

  public exportAsCSVFile(json: ExportRecord[], fileName: string): void {
    if (!json.length) {
      return;
    }

    const headers = Object.keys(json[0]);
    const lines = [headers.join(CSV_SEPARATOR)];

    json.forEach((record) => {
      const values = headers.map((key) =>
        this.stringifyValue(record[key] ?? null),
      );
      lines.push(values.join(CSV_SEPARATOR));
    });

    const data = lines.map((line) => `${line}\n`);
    const blob = new Blob(data, { type: CSV_TYPE });

    FileSaver.saveAs(
      blob,
      `${fileName}_export_${new Date().toISOString()}${CSV_EXTENSION}`,
    );
  }

  private writeWorkbook(workbook: XLSX.WorkBook): Blob {
    const binaryWorkbook = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'binary',
    });

    const buffer = new ArrayBuffer(binaryWorkbook.length);
    const view = new Uint8Array(buffer);

    for (let i = 0; i < binaryWorkbook.length; i++) {
      view[i] = binaryWorkbook.charCodeAt(i);
    }

    return new Blob([buffer], {
      type:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }

  private saveAsExcelFile(blob: Blob, fileName: string): void {
    FileSaver.saveAs(
      blob,
      `${fileName}_export_${new Date().toISOString()}${EXCEL_EXTENSION}`,
    );
  }

  private exportAsCSVFileFallback(
    json: ExportRecord[],
    fileName: string,
  ): void {
    if (!json.length) {
      return;
    }

    const headers = Object.keys(json[0]);
    const rows = [headers.join(TSV_SEPARATOR)];

    json.forEach((record) => {
      const row = headers
        .map((header) => this.escapeTabSeparatedValue(record[header] ?? null))
        .join(TSV_SEPARATOR);
      rows.push(row);
    });

    const data = new Blob([`${rows.join('\n')}\n`], {
      type: 'text/csv;charset=utf-8',
    });
    FileSaver.saveAs(
      data,
      `${fileName}_export_${new Date().toISOString()}${CSV_EXTENSION}`,
    );
  }

  private stringifyValue(value: ExportPrimitive): string {
    if (value === null) {
      return '';
    }

    return String(value);
  }

  private escapeTabSeparatedValue(value: ExportPrimitive): string {
    const normalized = this.stringifyValue(value);

    if (
      normalized.includes(TSV_SEPARATOR) ||
      normalized.includes('\n') ||
      normalized.includes('"')
    ) {
      return `"${normalized.replace(/"/g, '""')}"`;
    }

    return normalized;
  }
}
