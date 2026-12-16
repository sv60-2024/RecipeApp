import { Component, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PasswordService } from '../../core/services/password.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './change-password.component.html',
  styleUrl: './change-password.component.css'
})
export class ChangePasswordComponent {

  private readonly passwordService = inject(PasswordService);
  private readonly destroyRef = inject(DestroyRef);

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';

  isSubmitting = false;
  successMessage = '';
  errorMessage = '';

  onSubmit(): void {

    if (this.isSubmitting) {
      return;
    }

    this.successMessage = '';
    this.errorMessage = '';

    if (!this.currentPassword || !this.newPassword || !this.confirmPassword) {
      this.errorMessage = 'All fields are required.';
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage = 'New passwords do not match.';
      return;
    }

    if (this.currentPassword === this.newPassword) {
      this.errorMessage = 'New password must be different from current password.';
      return;
    }

    this.isSubmitting = true;

    this.passwordService
      .changePassword(
        this.currentPassword,
        this.newPassword,
        this.confirmPassword
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.successMessage = 'Password changed successfully.';
          this.currentPassword = '';
          this.newPassword = '';
          this.confirmPassword = '';
        },
        error: (error: HttpErrorResponse) => {
          this.isSubmitting = false;

          if (error.status === 400) {
            this.errorMessage =
              'Current password is incorrect or the new password is invalid.';
          } else if (error.status === 401) {
            this.errorMessage =
              'Your session has expired. Please log in again.';
          } else {
            this.errorMessage =
              'Something went wrong. Please try again.';
          }
        }
      });
  }
}