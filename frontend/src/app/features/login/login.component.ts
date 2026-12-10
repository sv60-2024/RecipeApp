import { Component, DestroyRef, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HomeSessionService } from '../../core/services/home-session.service';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class Login {
  private readonly session = inject(HomeSessionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  usernameOrEmail = '';
  password = '';

  isSubmitting = false;
  errorMessage = '';

  onSubmit(): void {
    if (
      this.isSubmitting ||
      !this.usernameOrEmail.trim() ||
      !this.password
    ) {
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    this.session
      .login(this.usernameOrEmail.trim(), this.password)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.router.navigate(['/home']);
        },
        error: (error: HttpErrorResponse) => {
          this.isSubmitting = false;

          if (error.status === 401) {
            this.errorMessage = 'Incorrect username/email or password.';
          } else if (error.status === 403) {
            this.errorMessage = 'Please activate your account before signing in.';
          } else {
            this.errorMessage = 'Login failed. Please try again.';
          }
        }
      });
  }
}