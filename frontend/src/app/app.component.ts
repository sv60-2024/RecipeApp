import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { HomeSessionService } from './core/services/home-session.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrl: './app.component.css'
})
export class App {
  protected readonly title = signal('recipe-app');
  protected readonly auth = inject(AuthService);
  protected readonly session = inject(HomeSessionService);
  private readonly router = inject(Router);

  get isLoggedIn(): boolean {
    return !!this.session.token && this.auth.role() !== null;
  }

  logout(): void {
    this.session.logout();
    this.router.navigate(['/home']);
  }
}