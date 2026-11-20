import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { select } from '@ngneat/elf';

import { getLogger } from '../../../config/loggerConfig';
import { AppConfig } from '../../../environments/environment';
import { ApiResponse } from '../../common/interfaces/api-response.interface';
import { buildActivityErrorMessage } from '../../common/utils/service-response-format.util';
import { ActivityPayload } from '../interfaces/activityPayload';
import { activityGeneratorStore } from '../state/activity-generator.state';

const log = getLogger('activity-generator.service.ts');

@Injectable({
  providedIn: 'root',
})
export class ActivityGeneratorService {
  private readonly http = inject(HttpClient);
  private loading = false;

  get isLoading(): boolean {
    return this.loading;
  }

  generateActivity(type: string | null, participants: number = 1): void {
    if (this.loading) {
      return;
    }
    const options = {
      headers: new HttpHeaders()
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json'),
      params: new HttpParams()
        .set('ts', new Date().getTime().toString())
        .set('participants', participants.toString())
        .set('type', type ?? ''),
      withCredentials: false,
    };

    activityGeneratorStore.update((state) => ({
      ...state,
      loaded: false,
      payload: null,
    }));
    this.loading = true;
    this.http
      .get<ApiResponse<ActivityPayload>>(
        `${AppConfig.serviceBasePaths.backend}/activity-generator/generate`,
        options,
      )
      .subscribe({
        next: (result: ApiResponse<ActivityPayload>) => {
          this.loading = false;
          if (result.status === 200) {
            activityGeneratorStore.update((state) => ({
              ...state,
              loaded: true,
              payload: result.payload ?? null,
            }));
            return;
          }

          activityGeneratorStore.update((state) => ({
            ...state,
            loaded: true,
            payload: null,
          }));

          const message = buildActivityErrorMessage(result);
          log.error(() => message);
        },
        error: (error: unknown) => {
          this.loading = false;
          activityGeneratorStore.update((state) => ({
            ...state,
            loaded: true,
            payload: null,
          }));

          log.error(() => buildActivityErrorMessage(error));
        },
      });
  }

  get activity$() {
    return activityGeneratorStore.pipe(select((state) => state));
  }
}
