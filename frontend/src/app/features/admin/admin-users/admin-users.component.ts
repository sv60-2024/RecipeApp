import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { AdminUser, AdminUserService } from '../../../core/services/admin-user.service';

@Component({
  selector: 'app-admin-users',
  standalone: false,
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.css'
})
export class AdminUsersComponent implements OnInit {
  private readonly adminUserService = inject(AdminUserService);
  private readonly cdr = inject(ChangeDetectorRef);

  users: AdminUser[] = [];
  loading = false;
  error = '';
  successMessage = '';
  promotingUserId: number | null = null;

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    this.adminUserService.getAllUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'Failed to load users.';
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  promoteUser(user: AdminUser): void {
    if (user.role === 'ADMIN' || this.promotingUserId !== null) {
      return;
    }

    this.promotingUserId = user.id;
    this.error = '';
    this.successMessage = '';
    this.cdr.markForCheck();

    this.adminUserService.promoteUser(user.id).subscribe({
      next: (updatedUser) => {
        this.users = this.users.map((currentUser) =>
          currentUser.id === updatedUser.id ? updatedUser : currentUser
        );

        this.successMessage = `${updatedUser.username} is now an administrator.`;
        this.promotingUserId = null;
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'Failed to assign administrator role.';
        this.promotingUserId = null;
        this.cdr.markForCheck();
      }
    });
  }
}