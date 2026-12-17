import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ContentReportService } from '../../core/services/content-report.service';
import {
  ContentReport, ReportTarget, reportStatusLabels, reportTargetLabels
} from '../../shared/models/content-report.model';

@Component({
  selector: 'app-my-reports',
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './my-reports.component.html',
  styleUrl: './reports.css'
})
export class MyReportsComponent {
  private readonly api = inject(ContentReportService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly reports = signal<ContentReport[]>([]);
  protected readonly target = signal<(ReportTarget & { label: string }) | null>(null);
  protected readonly reason = new FormControl('', { nonNullable: true });
  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  protected readonly pending = signal(false);
  protected readonly actionError = signal('');
  protected readonly message = signal('');
  protected readonly reasonError = signal(false);
  protected readonly statusLabels = reportStatusLabels;
  protected readonly targetLabels = reportTargetLabels;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const targetType = params.get('targetType');
      const targetId = Number(params.get('targetId'));
      this.reason.reset();
      this.reasonError.set(false);
      this.actionError.set('');
      this.target.set(
        (targetType === 'RECIPE' || targetType === 'COMMENT' || targetType === 'PHOTO')
          && Number.isSafeInteger(targetId) && targetId > 0
          ? { targetType, targetId, label: params.get('title') || `${reportTargetLabels[targetType]} #${targetId}` }
          : null
      );
    });
    this.load();
  }

  protected load(): void {
    if (this.loading() || this.pending()) return;
    this.loading.set(true);
    this.loadError.set('');
    this.api.listOwn().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: reports => {
        this.reports.set(reports);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Your reports could not be loaded.');
        this.loading.set(false);
      }
    });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const target = this.target();
    if (!target || this.pending() || this.loading()) return;
    const reason = this.reason.value.trim();
    this.reasonError.set(!reason || reason.length > 2000);
    if (this.reasonError()) return;

    this.pending.set(true);
    this.actionError.set('');
    this.message.set('');
    const { targetType, targetId } = target;
    this.api.create({ targetType, targetId }, reason).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: report => {
        this.reports.update(reports => [report, ...reports]);
        this.pending.set(false);
        this.target.set(null);
        this.reason.reset();
        void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
        this.message.set('Report submitted.');
      },
      error: (error: HttpErrorResponse) => {
        this.actionError.set(error.status === 501
          ? 'This content type cannot be reported yet.'
          : 'The report could not be submitted.');
        this.pending.set(false);
      }
    });
  }

  protected withdraw(report: ContentReport): void {
    if (report.status !== 'NEW' || this.pending() || this.loading()) return;
    this.pending.set(true);
    this.actionError.set('');
    this.message.set('');
    this.api.withdraw(report.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: updated => {
        this.reports.update(reports => reports.map(item => item.id === updated.id ? updated : item));
        this.pending.set(false);
        this.message.set('Report withdrawn.');
      },
      error: (error: HttpErrorResponse) => {
        this.pending.set(false);
        this.actionError.set(error.status === 409
          ? 'This report has already been processed.'
          : 'The report could not be withdrawn.');
        if (error.status === 409) this.load();
      }
    });
  }
}
