import {
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonIcon,
} from '@ionic/angular/standalone';
import { VaccineDataPayload } from '../../interfaces/vaccineDataPayload';

@Component({
  standalone: true,
  imports: [
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonIcon,
  ],
  selector: 'app-vaccine-card',
  templateUrl: './vaccine-card.component.html',
  styleUrls: ['./vaccine-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VaccineCardComponent implements OnChanges {
  @Input()
  vaccineDataPayload: VaccineDataPayload | null = null;

  institutionsText = '';
  mechanismText = '';
  sponsorsText = '';
  trialPhaseText = '';
  detailsText = '';

  private readonly htmlParser: DOMParser | null =
    typeof DOMParser === 'undefined' ? null : new DOMParser();

  private readonly htmlEntityMap: Readonly<Record<string, string>> = {
    '&nbsp;': ' ',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
  };

  ngOnChanges(_changes: SimpleChanges): void {
    this.institutionsText = this.formatList(
      this.vaccineDataPayload?.institutions,
    );
    this.mechanismText = this.formatRichText(
      this.vaccineDataPayload?.mechanism,
    );
    this.sponsorsText = this.formatList(this.vaccineDataPayload?.sponsors);
    this.trialPhaseText = this.formatRichText(
      this.vaccineDataPayload?.trialPhase,
    );
    this.detailsText = this.formatRichText(this.vaccineDataPayload?.details);
  }

  private formatList(items: ReadonlyArray<string> | null | undefined): string {
    return (items ?? [])
      .map((item) => this.formatRichText(item))
      .filter((item) => item.length > 0)
      .map((item) => `• ${item}`)
      .join('\n');
  }

  private formatRichText(content: string | null | undefined): string {
    if (!content) {
      return '';
    }

    const normalizedMarkup = content
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\s*\/p\s*>/gi, '\n\n')
      .replace(/<\s*p[^>]*>/gi, '')
      .replace(/<\s*\/div\s*>/gi, '\n')
      .replace(/<\s*div[^>]*>/gi, '')
      .replace(/<\s*li[^>]*>/gi, '• ')
      .replace(/<\s*\/li\s*>/gi, '\n')
      .replace(/<\s*\/ul\s*>/gi, '\n')
      .replace(/<\s*\/ol\s*>/gi, '\n');

    const plainText = this.htmlParser
      ? this.parseRichTextWithDomParser(normalizedMarkup)
      : this.parseRichTextWithoutDomParser(normalizedMarkup);

    return this.normalizePlainText(plainText);
  }

  private parseRichTextWithDomParser(content: string): string {
    const parsedDocument = this.htmlParser!.parseFromString(
      content,
      'text/html',
    );

    parsedDocument
      .querySelectorAll('script, style')
      .forEach((element) => element.remove());

    return parsedDocument.body.textContent ?? '';
  }

  private parseRichTextWithoutDomParser(content: string): string {
    return this.decodeHtmlEntities(
      content
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ''),
    );
  }

  private decodeHtmlEntities(content: string): string {
    return Object.entries(this.htmlEntityMap).reduce(
      (result, [entity, value]) =>
        result.replace(new RegExp(entity, 'g'), value),
      content,
    );
  }

  private normalizePlainText(content: string): string {
    return content
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}
