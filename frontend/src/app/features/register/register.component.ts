import { Component } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
  AsyncValidatorFn
} from '@angular/forms';

import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, timer } from 'rxjs';
import { switchMap, map, catchError, finalize } from 'rxjs/operators';

@Component({
  selector: 'app-register',
  standalone: false,
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {

  registerForm: FormGroup;

  submitted = false;
  isSubmitting = false;

  successMessage = '';
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private http: HttpClient
  ) {
    this.registerForm = this.fb.group(
      {
        username: [
          '',
          [Validators.required],
          [this.checkAvailability('username')]
        ],

        email: [
          '',
          [Validators.required, Validators.email],
          [this.checkAvailability('email')]
        ],

        password: [
          '',
          [Validators.required, Validators.minLength(8)]
        ],

        confirmPassword: [
          '',
          [Validators.required]
        ]
      },
      {
        validators: this.passwordMatchValidator
      }
    );
  }

  checkAvailability(field: string): AsyncValidatorFn {

    return (control: AbstractControl): Observable<ValidationErrors | null> => {

      const value = control.value?.trim();

      if (!value) {
        return of(null);
      }

      return timer(400).pipe(
        switchMap(() => {

          const params = new HttpParams()
            .set('field', field)
            .set('value', value);

          return this.http.get<boolean>(
            'http://localhost:8080/api/auth/check-availability',
            { params }
          );
        }),

        map(available => {
          return available ? null : { alreadyTaken: true };
        }),

        catchError(() => {
          return of({ availabilityCheckFailed: true });
        })
      );
    };
  }

  passwordMatchValidator(
    control: AbstractControl
  ): ValidationErrors | null {

    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;

    if (password !== confirmPassword) {
      return { passwordMismatch: true };
    }

    return null;
  }

  onSubmit(): void {

    this.submitted = true;

    this.successMessage = '';
    this.errorMessage = '';

    if (this.isSubmitting) {
      return;
    }

    if (this.registerForm.invalid || this.registerForm.pending) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const data = this.registerForm.value;

    this.isSubmitting = true;

    this.http.post(
      'http://localhost:8080/api/auth/register',
      {
        username: data.username.trim(),
        email: data.email.trim(),
        password: data.password,
        confirmPassword: data.confirmPassword
      },
      {
        responseType: 'text'
      }
    )
    .pipe(
      finalize(() => {
        this.isSubmitting = false;
      })
    )
    .subscribe({

      next: () => {

        this.successMessage =
          'Registration successful! Check your email to activate your account.';

        this.errorMessage = '';

        this.registerForm.reset();
        this.submitted = false;
      },

      error: (error) => {

        this.successMessage = '';

        if (error.status === 409) {
          this.errorMessage =
            'Username or email is already registered.';
        } else if (error.status === 400) {
          this.errorMessage =
            'Invalid registration data. Please check your input.';
        } else {
          this.errorMessage =
            'Registration failed. Please try again.';
        }
      }

    });
  }
}