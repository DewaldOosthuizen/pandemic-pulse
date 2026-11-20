import { Pipe, PipeTransform } from '@angular/core';
import { DatePipe } from '@angular/common';

@Pipe({
  standalone: true,
  name: 'customDate2',
})
export class CustomDatePipe2 extends DatePipe implements PipeTransform {
  override transform(
    value: string | number | Date | null | undefined,
    _format?: string,
    timezone?: string,
    locale?: string,
  ): string | null;
  override transform(
    value: string | number | Date,
    _format?: string,
    timezone?: string,
    locale?: string,
  ): string | null;
  override transform(
    value: null | undefined,
    _format?: string,
    timezone?: string,
    locale?: string,
  ): null;
  override transform(
    value: string | number | Date | null | undefined,
    _format?: string,
    timezone?: string,
    locale?: string,
  ): string | null {
    if (value === null || value === undefined) {
      return null;
    }

    return super.transform(value, 'M/d/yyyy', timezone, locale);
  }
}
