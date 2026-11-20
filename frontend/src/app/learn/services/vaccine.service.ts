import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { select } from '@ngneat/elf';
import { map } from 'rxjs/operators';

import { getLogger } from '../../../config/loggerConfig';
import { AppConfig } from '../../../environments/environment';
import { ApiResponse } from '../../common/interfaces/api-response.interface';
import { AppHttpService } from '../../common/providers/app-http.service';
import { buildVaccineErrorMessage } from '../../common/utils/service-response-format.util';
import { VaccinePayload } from '../interfaces/vaccinePayload';
import { VaccineQuery } from '../query/vaccine.query';

const log = getLogger('vaccine.service.ts');

@Injectable({
  providedIn: 'root',
})
export class VaccineService {
  constructor(
    private readonly http: HttpClient,
    private readonly appHttp: AppHttpService,
    private readonly vaccineQuery: VaccineQuery,
  ) {}

  init(): void {
    this.getVaccines();
  }

  getVaccines(): void {
    this.vaccineQuery.setLoaded(false);
    this.vaccineQuery.setPayload(null);
    this.http
      .get<ApiResponse<VaccinePayload>>(
        `${AppConfig.serviceBasePaths.backend}/vaccine/vaccines`,
        this.appHttp.defaultGetOptionsAsResponse,
      )
      .subscribe({
        next: (result) => {
          if (result.body?.status === 200) {
            this.vaccineQuery.setPayload(result.body.payload ?? null);
            this.vaccineQuery.setLoaded(true);
            return;
          }

          this.vaccineQuery.setPayload(null);
          this.vaccineQuery.setLoaded(true);
          this.vaccineQuery.setError(
            buildVaccineErrorMessage(result.body ?? result),
          );
        },
        error: (err: HttpErrorResponse) => {
          log.error(() => `getVaccines failed: ${err.message}`);
          this.vaccineQuery.setLoaded(true);
          this.vaccineQuery.setError('Failed to get vaccine details');
        },
      });
  }

  get vaccine$() {
    return this.vaccineQuery.selectPayload();
  }

  get loading$() {
    return this.vaccineQuery.selectLoaded().pipe(map((loaded) => !loaded));
  }

  get loaded$() {
    return this.vaccineQuery.selectLoaded();
  }
}
