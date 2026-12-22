import {
  Directive,
  DestroyRef,
  ElementRef,
  Input,
  OnChanges,
  inject
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { HomeSessionService } from '../../core/services/home-session.service';

@Directive({
  selector: 'img[appAuthenticatedImage]',
  standalone: true
})
export class AuthenticatedImageDirective implements OnChanges {

  @Input({ required: true })
  appAuthenticatedImage = '';

  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);
  private readonly element = inject<ElementRef<HTMLImageElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  private currentObjectUrl: string | null = null;
  private requestVersion = 0;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.requestVersion++;
      this.clearObjectUrl();
    });
  }

  ngOnChanges(): void {
    const url = this.appAuthenticatedImage;

    this.requestVersion++;
    const version = this.requestVersion;

    this.clearObjectUrl();
    this.element.nativeElement.removeAttribute('src');

    if (!url) {
      return;
    }

    this.http.get(url, {
      headers: this.session.headers(),
      responseType: 'blob'
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: blob => {
          if (version !== this.requestVersion) {
            return;
          }

          if (!blob.type.startsWith('image/')) {
            console.error('Response is not an image:', url);
            return;
          }

          this.currentObjectUrl = URL.createObjectURL(blob);
          this.element.nativeElement.src = this.currentObjectUrl;
        },
        error: error => {
          if (version !== this.requestVersion) {
            return;
          }

          console.error('Failed to load recipe image:', error);
        }
      });
  }

  private clearObjectUrl(): void {
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
  }
}