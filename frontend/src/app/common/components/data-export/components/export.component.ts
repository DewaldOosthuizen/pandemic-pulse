import { Component, Input } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import {
  IonGrid,
  IonRow,
  IonCol,
  IonItem,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonIcon,
} from '@ionic/angular/standalone';

import { getLogger } from '../../../../../config/loggerConfig';
import { ExportRecord } from '../interfaces/export-record.interface';
import { DocumentExportService } from '../services/document-export.service';

const log = getLogger('export.component.ts');

interface ExportSourceLike {
  data: unknown[];
  filteredData: unknown[];
}

@Component({
  standalone: true,
  imports: [
    IonGrid,
    IonRow,
    IonCol,
    IonItem,
    IonSelect,
    IonSelectOption,
    IonButton,
    IonIcon,
  ],
  selector: 'app-export-button',
  templateUrl: './export.component.html',
  styleUrls: ['./export.component.scss'],
})
export class ExportComponent {
  @Input() source: unknown;
  @Input() fileName = '';
  @Input() excludeColumn: string[] = [];
  exportOption = '';
  data: ExportRecord[] = [];

  constructor(private readonly documentExportService: DocumentExportService) {
    this.source = new MatTableDataSource<unknown>([]);
  }

  getSelectedValue(event: { detail?: { value?: string } }): void {
    this.exportOption = event.detail?.value ?? '';
  }

  export(): void {
    log.info(() => 'Clicked on export');
    this.data = this.extractExportRows(this.source);
    log.info(
      () => `Prepared ${this.data.length} export rows for ${this.fileName}`,
    );

    if (!this.data.length) {
      return;
    }

    log.info(() => `Export option selected: ${this.exportOption}`);

    if (this.exportOption === 'csv') {
      this.exportAsCSV();
    } else if (this.exportOption === 'excel') {
      this.exportAsXLSX();
    }
  }

  private extractExportRows(source: unknown): ExportRecord[] {
    if (!this.isExportSourceLike(source)) {
      return [];
    }

    const rows = source.filteredData.length ? source.filteredData : source.data;

    return rows.map((row) => this.sanitizeExportRow(row));
  }

  private sanitizeExportRow(row: unknown): ExportRecord {
    if (!this.isExportRow(row)) {
      return {};
    }

    const sanitizedRow: ExportRecord = {};

    Object.entries(row).forEach(([key, value]) => {
      if (this.excludeColumn.includes(key)) {
        return;
      }

      sanitizedRow[key] = this.toExportPrimitive(value);
    });

    return sanitizedRow;
  }

  private isExportSourceLike(value: unknown): value is ExportSourceLike {
    return (
      value instanceof MatTableDataSource ||
      (typeof value === 'object' &&
        value !== null &&
        Array.isArray((value as ExportSourceLike).data) &&
        Array.isArray((value as ExportSourceLike).filteredData))
    );
  }

  private isExportRow(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private toExportPrimitive(value: unknown): ExportRecord[string] {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      return value;
    }

    if (value instanceof Date) {
      return value.toISOString();
    }

    if (value === undefined) {
      return null;
    }

    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  exportAsCSV(): void {
    this.documentExportService.exportAsCSVFile(this.data, this.fileName);
  }

  exportAsXLSX(): void {
    this.documentExportService.exportAsExcelFile(this.data, this.fileName);
  }
}
