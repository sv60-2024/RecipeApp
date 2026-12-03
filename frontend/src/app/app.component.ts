import { Component, inject, signal } from '@angular/core';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrl: './app.component.css',
})
export class App {
  protected readonly title = signal('recipe-app');
  protected readonly auth = inject(AuthService);
}