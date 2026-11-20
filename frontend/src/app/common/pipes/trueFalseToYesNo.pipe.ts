import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  standalone: true,
  name: 'TrueFalseToYesNo',
})
export class TrueFalseToYesNoPipe implements PipeTransform {
  transform(tf: boolean | string | null | undefined): string {
    if (tf === null || tf === undefined) {
      return '';
    }

    const normalizedValue = String(tf);
    return normalizedValue === 'true' ? 'Yes' : 'No';
  }
}
