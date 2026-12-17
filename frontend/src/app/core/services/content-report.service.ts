import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ContentReport, ReportTarget } from '../../shared/models/content-report.model';
import { HomeSessionService } from './home-session.service';

@Injectable({ providedIn: 'root' })
export class ContentReportService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);
  private readonly api = 'http://localhost:8080/api';

  listOwn() {
    return this.http.get<ContentReport[]>(`${this.api}/reports`, { headers: this.session.headers() });
  }

  create(target: ReportTarget, reason: string) {
    return this.http.post<ContentReport>(`${this.api}/reports`, { ...target, reason }, {
      headers: this.session.headers()
    });
  }

  withdraw(id: number) {
    return this.http.patch<ContentReport>(`${this.api}/reports/${id}/withdraw`, null, {
      headers: this.session.headers()
    });
  }

  listForModeration() {
    return this.http.get<ContentReport[]>(`${this.api}/admin/reports`, { headers: this.session.headers() });
  }

  decide(id: number, decision: { decision: 'ACCEPT' | 'REJECT'; reason: string | null; removeContent: boolean }) {
    return this.http.patch<ContentReport>(`${this.api}/admin/reports/${id}/decision`, decision, {
      headers: this.session.headers()
    });
  }
}
