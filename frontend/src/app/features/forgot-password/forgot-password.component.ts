import { Component, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PasswordService } from '../../core/services/password.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css'
})
export class ForgotPasswordComponent {

  private readonly passwordService = inject(PasswordService);
  private readonly destroyRef = inject(DestroyRef);

  email = '';
  isSubmitting = false;
  successMessage = '';
  errorMessage = '';

  onSubmit(): void {

    if (this.isSubmitting || !this.email.trim()) {
      return;
    }

    this.isSubmitting = true;
    this.successMessage = '';
    this.errorMessage = '';

    this.passwordService
      .forgotPassword(this.email.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.successMessage =
            'If an active account exists with this email, a password reset link has been sent.';
        },
        error: (error: HttpErrorResponse) => {
          this.isSubmitting = false;

          if (error.status === 400) {
            this.errorMessage = 'Please enter a valid email address.';
          } else {
            this.errorMessage = 'Something went wrong. Please try again.';
          }
        }
      });
  }
}