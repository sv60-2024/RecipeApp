import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  RecipeMediaInput,
  createEmptyRecipeMedia
} from '../../models/recipe-form.model';

interface PhotoPreview {
  file: File;
  url: string;
}

@Component({
  selector: 'app-recipe-media',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './recipe-media.component.html',
  styleUrl: './recipe-media.component.css'
})
export class RecipeMediaComponent implements OnChanges, OnDestroy {
  @Input() media: RecipeMediaInput = createEmptyRecipeMedia();
  @Input() disabled = false;

  @Output() mediaChange = new EventEmitter<RecipeMediaInput>();

  readonly maxImageSize = 10 * 1024 * 1024;
  readonly maxVideoSize = 50 * 1024 * 1024;

  mainPhotoPreview: string | null = null;
  additionalPhotoPreviews: PhotoPreview[] = [];
  videoPreview: string | null = null;

  errorMessage = '';

  isDraggingMainPhoto = false;
  isDraggingAdditionalPhotos = false;
  isDraggingVideo = false;

  private objectUrls: string[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['media']) {
      this.refreshPreviews();
    }
  }

  ngOnDestroy(): void {
    this.clearObjectUrls();
  }

  onMainPhotoSelected(event: Event): void {
    if (this.disabled) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (file) {
      this.setMainPhoto(file);
    }

    input.value = '';
  }

  onAdditionalPhotosSelected(event: Event): void {
    if (this.disabled) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    this.addAdditionalPhotos(files);

    input.value = '';
  }

  onVideoSelected(event: Event): void {
    if (this.disabled) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (file) {
      this.setVideoFile(file);
    }

    input.value = '';
  }

  onDragOver(
    event: DragEvent,
    type: 'main' | 'additional' | 'video'
  ): void {
    event.preventDefault();

    if (this.disabled) {
      return;
    }

    this.setDragging(type, true);
  }

  onDragLeave(
    event: DragEvent,
    type: 'main' | 'additional' | 'video'
  ): void {
    event.preventDefault();

    this.setDragging(type, false);
  }

  onDrop(
    event: DragEvent,
    type: 'main' | 'additional' | 'video'
  ): void {
    event.preventDefault();

    this.setDragging(type, false);

    if (this.disabled) {
      return;
    }

    const files = Array.from(event.dataTransfer?.files ?? []);

    if (files.length === 0) {
      return;
    }

    switch (type) {
      case 'main':
        this.setMainPhoto(files[0]);
        break;

      case 'additional':
        this.addAdditionalPhotos(files);
        break;

      case 'video':
        this.setVideoFile(files[0]);
        break;
    }
  }

  removeMainPhoto(): void {
    if (this.disabled) {
      return;
    }

    this.errorMessage = '';

    this.updateMedia({
      ...this.media,
      mainPhoto: null
    });
  }

  removeAdditionalPhoto(index: number): void {
    if (this.disabled) {
      return;
    }

    this.errorMessage = '';

    this.updateMedia({
      ...this.media,
      additionalPhotos: this.media.additionalPhotos.filter(
        (_, i) => i !== index
      )
    });
  }

  removeVideo(): void {
    if (this.disabled) {
      return;
    }

    this.errorMessage = '';

    this.updateMedia({
      ...this.media,
      videoFile: null
    });
  }

  updateVideoUrl(value: string): void {
    if (this.disabled) {
      return;
    }

    const url = value.trim();

    if (url && !this.isValidVideoUrl(url)) {
      this.errorMessage =
        'Please enter a valid video URL starting with http:// or https://.';
    } else {
      this.errorMessage = '';
    }

    this.updateMedia({
      ...this.media,
      videoUrl: value,
      videoFile: url ? null : this.media.videoFile
    });
  }

  private setMainPhoto(file: File): void {
    const error = this.validateImage(file);

    if (error) {
      this.errorMessage = error;
      return;
    }

    this.errorMessage = '';

    this.updateMedia({
      ...this.media,
      mainPhoto: file
    });
  }

  private addAdditionalPhotos(files: File[]): void {
    if (files.length === 0) {
      return;
    }

    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of files) {
      const error = this.validateImage(file);

      if (error) {
        errors.push(`${file.name}: ${error}`);
      } else {
        validFiles.push(file);
      }
    }

    this.errorMessage = errors.join(' ');

    if (validFiles.length === 0) {
      return;
    }

    this.updateMedia({
      ...this.media,
      additionalPhotos: [
        ...this.media.additionalPhotos,
        ...validFiles
      ]
    });
  }

  private setVideoFile(file: File): void {
    const error = this.validateVideo(file);

    if (error) {
      this.errorMessage = error;
      return;
    }

    this.errorMessage = '';

    this.updateMedia({
      ...this.media,
      videoFile: file,
      videoUrl: ''
    });
  }

  private validateImage(file: File): string | null {
    if (!file.type.startsWith('image/')) {
      return 'Please select a valid image file.';
    }

    if (file.size > this.maxImageSize) {
      return 'Image size must not exceed 10 MB.';
    }

    if (file.size === 0) {
      return 'The selected image is empty.';
    }

    return null;
  }

  private validateVideo(file: File): string | null {
    if (!file.type.startsWith('video/')) {
      return 'Please select a valid video file.';
    }

    if (file.size > this.maxVideoSize) {
      return 'Video size must not exceed 50 MB.';
    }

    if (file.size === 0) {
      return 'The selected video is empty.';
    }

    return null;
  }

  private isValidVideoUrl(value: string): boolean {
    try {
      const url = new URL(value);

      return (
        (url.protocol === 'http:' || url.protocol === 'https:') &&
        Boolean(url.hostname)
      );
    } catch {
      return false;
    }
  }

  private updateMedia(value: RecipeMediaInput): void {
    this.media = value;

    this.refreshPreviews();

    this.mediaChange.emit(value);
  }

  private refreshPreviews(): void {
    this.clearObjectUrls();

    this.mainPhotoPreview = this.media.mainPhoto
      ? this.createPreviewUrl(this.media.mainPhoto)
      : null;

    this.additionalPhotoPreviews = this.media.additionalPhotos.map(
      file => ({
        file,
        url: this.createPreviewUrl(file)
      })
    );

    this.videoPreview = this.media.videoFile
      ? this.createPreviewUrl(this.media.videoFile)
      : null;
  }

  private createPreviewUrl(file: File): string {
    const url = URL.createObjectURL(file);

    this.objectUrls.push(url);

    return url;
  }

  private clearObjectUrls(): void {
    for (const url of this.objectUrls) {
      URL.revokeObjectURL(url);
    }

    this.objectUrls = [];
  }

  private setDragging(
    type: 'main' | 'additional' | 'video',
    value: boolean
  ): void {
    switch (type) {
      case 'main':
        this.isDraggingMainPhoto = value;
        break;

      case 'additional':
        this.isDraggingAdditionalPhotos = value;
        break;

      case 'video':
        this.isDraggingVideo = value;
        break;
    }
  }
}