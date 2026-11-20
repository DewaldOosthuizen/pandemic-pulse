import { Pipe, PipeTransform } from '@angular/core';

type JsonLike =
  string | number | boolean | null | JsonLike[] | { [key: string]: JsonLike };

@Pipe({
  standalone: true,
  name: 'prettyJson',
})
export class PrettyJsonPipe implements PipeTransform {
  transform(value: JsonLike | String, _args?: string): string {
    if (value instanceof String) {
      const parsedValue = JSON.parse(value.toString()) as JsonLike;
      return JSON.stringify(parsedValue, null, 2).trim();
    }

    return JSON.stringify(value, null, 2).trim();
  }
}
