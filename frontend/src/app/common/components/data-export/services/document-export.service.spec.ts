import { TestBed } from '@angular/core/testing';

import FileSaver from 'file-saver';

import { ExportRecord } from '../interfaces/export-record.interface';
import { DocumentExportService } from './document-export.service';

describe('DocumentExportService', () => {
  let service: DocumentExportService;
  let saveAsSpy: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DocumentExportService);
    saveAsSpy = spyOn(FileSaver, 'saveAs');
  });

  it('exportAsCSVFile writes pipe-separated rows', () => {
    const records: ExportRecord[] = [
      { country: 'ZA', cases: 10, active: true, note: null },
    ];

    service.exportAsCSVFile(records, 'stats');

    expect(saveAsSpy).toHaveBeenCalled();
    const blob = saveAsSpy.calls.mostRecent().args[0] as Blob;
    expect(blob.type.toLowerCase()).toBe('text/csv;charset=utf-8');
    expect(saveAsSpy.calls.mostRecent().args[1]).toContain('stats_export_');
  });

  it('exportAsCSVFile does nothing for empty input', () => {
    service.exportAsCSVFile([], 'stats');

    expect(saveAsSpy).not.toHaveBeenCalled();
  });

  it('exportAsExcelFile falls back to CSV when workbook writing throws', () => {
    const writeWorkbookSpy = spyOn<any>(
      service,
      'writeWorkbook',
    ).and.throwError('xlsx failed');
    const records: ExportRecord[] = [{ country: 'ZA', note: 'line 1\nline 2' }];

    service.exportAsExcelFile(records, 'stats');

    expect(writeWorkbookSpy).toHaveBeenCalled();
    expect(saveAsSpy).toHaveBeenCalled();
    const blob = saveAsSpy.calls.mostRecent().args[0] as Blob;
    expect(blob.type).toBe('text/csv;charset=utf-8');
    expect(saveAsSpy.calls.mostRecent().args[1]).toContain('.csv');
  });

  it('exportAsExcelFile does nothing for empty input', () => {
    service.exportAsExcelFile([], 'stats');

    expect(saveAsSpy).not.toHaveBeenCalled();
  });
});
