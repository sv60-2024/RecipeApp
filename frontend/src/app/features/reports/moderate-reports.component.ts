import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ContentReportService } from '../../core/services/content-report.service';
import { CreatedRecipeResponse, RecipeService } from '../../core/services/recipe.service';
import {
  ContentReport, reportStatusLabels, reportTargetLabels
} from '../../shared/models/content-report.model';

@Component({
  selector: 'app-moderate-reports',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './moderate-reports.component.html',
  styleUrl: './reports.css'
})
export class ModerateReportsComponent {
  private readonly api = inject(ContentReportService);
  private readonly recipes = inject(RecipeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly reports = signal<ContentReport[]>([]);
  protected readonly view = signal<'active' | 'processed'>('active');
  protected readonly visibleReports = computed(() =>
    this.reports().filter(report => (report.status === 'NEW') === (this.view() === 'active'))
  );
  protected readonly selected = signal<ContentReport | null>(null);
  protected readonly recipe = signal<CreatedRecipeResponse | null>(null);
  protected readonly readingContent = signal(false);
  protected readonly contentError = signal('');
  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  protected readonly pending = signal(false);
  protected readonly actionError = signal('');
  protected readonly message = signal('');
  protected readonly rejectionReason = new FormControl('', { nonNullable: true });
  protected readonly removeContent = new FormControl(false, { nonNullable: true });
  protected readonly statusLabels = reportStatusLabels;
  protected readonly targetLabels = reportTargetLabels;

  constructor() {
    this.load();
  }

  protected load(): void {
    if (this.loading() || this.pending()) return;
    this.loading.set(true);
    this.loadError.set('');
    this.api.listForModeration().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: reports => {
        this.reports.set(reports);
        const id = this.selected()?.id;
        this.selected.set(reports.find(report => report.id === id) ?? null);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('The reports could not be loaded.');
        this.loading.set(false);
      }
    });
  }

  protected changeView(view: 'active' | 'processed'): void {
    this.view.set(view);
    this.selected.set(null);
    this.actionError.set('');
  }

  protected open(report: ContentReport): void {
    this.selected.set(report);
    this.recipe.set(null);
    this.contentError.set('');
    this.actionError.set('');
    this.message.set('');
    this.rejectionReason.reset('');
    this.removeContent.reset(false);
    this.readingContent.set(false);

    if (report.targetType !== 'RECIPE') {
      this.contentError.set('A preview for this content type is unavailable.');
      return;
    }

    this.readingContent.set(true);
    this.recipes.getRecipe(report.targetId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: recipe => {
        if (this.selected()?.id !== report.id) return;
        this.recipe.set(recipe);
        this.readingContent.set(false);
      },
      error: (error: HttpErrorResponse) => {
        if (this.selected()?.id !== report.id) return;
        this.contentError.set(error.status === 404 ? 'The recipe is no longer available.' : 'The recipe could not be loaded.');
        this.readingContent.set(false);
      }
    });
  }

  protected decide(decision: 'ACCEPT' | 'REJECT'): void {
    const report = this.selected();
    if (report?.status !== 'NEW' || this.pending() || this.loading()) return;
    const reason = this.rejectionReason.value.trim();
    this.actionError.set('');
    this.message.set('');
    if (decision === 'REJECT' && (!reason || reason.length > 2000)) {
      this.actionError.set('Enter a reason for rejecting the report.');
      return;
    }

    const removeContent = decision === 'ACCEPT' && this.removeContent.value;
    this.pending.set(true);
    this.api.decide(report.id, {
      decision,
      reason: decision === 'REJECT' ? reason : null,
      removeContent
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: updated => {
        this.reports.update(reports => reports.map(item => item.id === updated.id ? updated : item));
        this.view.set('processed');
        this.selected.set(updated);
        if (removeContent) {
          this.recipe.set(null);
          this.contentError.set('The reported content was removed.');
        }
        this.readingContent.set(false);
        this.pending.set(false);
        this.message.set(decision === 'ACCEPT' ? 'Report accepted.' : 'Report rejected.');
      },
      error: (error: HttpErrorResponse) => {
        this.pending.set(false);
        this.actionError.set(error.status === 409
          ? 'This report has already been processed.'
          : 'The decision could not be saved.');
        if (error.status === 409) this.load();
      }
    });
  }
}
