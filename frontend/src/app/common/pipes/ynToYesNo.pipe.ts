import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  standalone: true,
  name: 'YNToYesNo',
})
export class YNToYesNoPipe implements PipeTransform {
  transform(yn: string): string {
    if (!yn) {
      return yn;
    }

    const yns = yn.trim().toLowerCase();

    if ('y' === yns || 'yes' === yns) {
      return 'Yes';
    } else if ('n' === yns || 'no' === yns) {
      return 'No';
    } else {
      return 'No';
    }
  }
}
