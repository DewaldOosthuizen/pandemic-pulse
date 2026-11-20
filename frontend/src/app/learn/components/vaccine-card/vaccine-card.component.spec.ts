import { SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { VaccineCardComponent } from './vaccine-card.component';

describe('VaccineCardComponent', () => {
  let component: VaccineCardComponent;
  let fixture: ComponentFixture<VaccineCardComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [VaccineCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(VaccineCardComponent);
    component = fixture.componentInstance;
    component.vaccineDataPayload = {
      candidate: 'Test Vaccine',
      mechanism: '<strong>mRNA</strong><br>Two doses',
      sponsors: ['<script>alert(1)</script>ACME Labs'],
      details: '<p>Protects against <em>severe</em> disease.</p>',
      trialPhase: 'Phase <b>III</b>',
      institutions: ['Institute A', 'Institute B'],
    };
    component.ngOnChanges({
      vaccineDataPayload: new SimpleChange(
        null,
        component.vaccineDataPayload,
        true,
      ),
    });
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should convert markup into safe plain text for display', () => {
    expect(component.mechanismText).toBe('mRNA\nTwo doses');
    expect(component.trialPhaseText).toBe('Phase III');
    expect(component.detailsText).toBe('Protects against severe disease.');
    expect(component.institutionsText).toBe('• Institute A\n• Institute B');
    expect(component.sponsorsText).toBe('• ACME Labs');
  });

  it('should sanitize content consistently without DOMParser', () => {
    (component as any).htmlParser = null;

    const fallbackResult = (component as any).formatRichText(
      '<script>alert(1)</script>A&nbsp;B<br><style>.x{}</style>C',
    );

    expect(fallbackResult).toBe('A B\nC');
  });
});
