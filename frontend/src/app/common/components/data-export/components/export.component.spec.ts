import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatTableDataSource } from '@angular/material/table';

import { ExportRecord } from '../interfaces/export-record.interface';
import { DocumentExportService } from '../services/document-export.service';
import { ExportComponent } from './export.component';

type ExportSourceRow = Record<string, unknown>;

describe('ExportComponent', () => {
  let component: ExportComponent;
  let fixture: ComponentFixture<ExportComponent>;
  let documentExportServiceSpy: jasmine.SpyObj<DocumentExportService>;

  beforeEach(async () => {
    documentExportServiceSpy = jasmine.createSpyObj<DocumentExportService>(
      'DocumentExportService',
      ['exportAsCSVFile', 'exportAsExcelFile'],
    );

    await TestBed.configureTestingModule({
      imports: [ExportComponent],
      providers: [
        { provide: DocumentExportService, useValue: documentExportServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create without error', () => {
    expect(component).toBeTruthy();
  });

  it('fileName defaults to empty string', () => {
    expect(component.fileName).toBe('');
  });

  it('excludeColumn defaults to empty array', () => {
    expect(component.excludeColumn).toEqual([]);
  });

  it('source defaults to an empty MatTableDataSource', () => {
    const source = component.source as MatTableDataSource<ExportSourceRow>;

    expect(source).toBeInstanceOf(MatTableDataSource);
    expect(source.data).toEqual([]);
  });

  it('export() with csv calls exportAsCSVFile with sanitized rows', () => {
    component.exportOption = 'csv';
    component.fileName = 'stats';
    component.source = createDataSource([
      {
        a: 1,
        nested: { active: true },
        created: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);

    component.export();

    expect(documentExportServiceSpy.exportAsCSVFile).toHaveBeenCalledWith(
      [
        {
          a: 1,
          nested: '{"active":true}',
          created: '2026-01-01T00:00:00.000Z',
        },
      ],
      'stats',
    );
  });

  it('export() with excel calls exportAsExcelFile', () => {
    component.exportOption = 'excel';
    component.source = createDataSource([{ a: 1 }]);

    component.export();

    expect(documentExportServiceSpy.exportAsExcelFile).toHaveBeenCalledWith(
      [{ a: 1 }],
      '',
    );
  });

  it('export() strips excluded columns', () => {
    component.exportOption = 'csv';
    component.excludeColumn = ['secret'];
    component.source = createDataSource([{ a: 1, secret: 'hidden' }]);

    component.export();

    expect(documentExportServiceSpy.exportAsCSVFile).toHaveBeenCalledWith(
      [{ a: 1 }],
      '',
    );
  });

  it('export() prefers filteredData over source data', () => {
    component.exportOption = 'csv';
    component.source = createDataSource<ExportRecord>([
      { country: 'ZA' },
      { country: 'US' },
    ]);
    (component.source as MatTableDataSource<ExportSourceRow>).filteredData = [
      { country: 'ZA' } as ExportSourceRow,
    ];

    component.export();

    expect(documentExportServiceSpy.exportAsCSVFile).toHaveBeenCalledWith(
      [{ country: 'ZA' }],
      '',
    );
  });

  it('export() does nothing when no export option is selected', () => {
    component.source = createDataSource([{ a: 1 }]);

    component.export();

    expect(documentExportServiceSpy.exportAsCSVFile).not.toHaveBeenCalled();
    expect(documentExportServiceSpy.exportAsExcelFile).not.toHaveBeenCalled();
  });
});

function createDataSource<T extends ExportSourceRow>(
  rows: T[],
): MatTableDataSource<ExportSourceRow> {
  return new MatTableDataSource<ExportSourceRow>(rows as ExportSourceRow[]);
}
