import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PasswordService } from '../../core/services/password.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.css'
})
export class ResetPasswordComponent implements OnInit {

  private readonly passwordService = inject(PasswordService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  token = '';
  newPassword = '';
  confirmPassword = '';

  isSubmitting = false;
  isSuccess = false;

  successMessage = '';
  errorMessage = '';

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';

    if (!this.token) {
      this.errorMessage = 'Invalid password reset link.';
    }
  }

  onSubmit(): void {

    if (this.isSubmitting || this.isSuccess || !this.token) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.newPassword || !this.confirmPassword) {
      this.errorMessage = 'All fields are required.';
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match.';
      return;
    }

    this.isSubmitting = true;

    this.passwordService
      .resetPassword(
        this.token,
        this.newPassword,
        this.confirmPassword
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.isSuccess = true;
          this.successMessage = 'Password reset successfully. You can now log in.';
          this.newPassword = '';
          this.confirmPassword = '';
          this.token = '';
        },
        error: (error: HttpErrorResponse) => {
          this.isSubmitting = false;

          if (error.status === 400) {
            this.errorMessage =
              'Invalid or expired reset token, or invalid password. Please request a new link.';
          } else {
            this.errorMessage = 'Something went wrong. Please try again.';
          }
        }
      });
  }
}