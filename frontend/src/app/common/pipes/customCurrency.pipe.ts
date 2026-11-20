import { Pipe, PipeTransform } from '@angular/core';
import { CurrencyPipe } from '@angular/common';

@Pipe({
  standalone: true,
  name: 'ZARCurrency',
})
export class CustomCurrencyPipe implements PipeTransform {
  transform(value: number): string {
    const val = value ? value : 0.0;
    const formattedAmount: string | null = new CurrencyPipe('en_ZA').transform(
      val,
      'ZAR',
      'code',
      '1.2-2',
    );
    return formattedAmount ? formattedAmount.replace('ZA', '') : '';
  }
}
