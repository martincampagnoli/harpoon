import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { Logo } from '../ui/logo';

@Component({
  selector: 'hp-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Logo,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatToolbarModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  template: `
    <mat-toolbar class="bar">
      <a routerLink="/" class="home" aria-label="Harpoon home"
        ><hp-logo [size]="28"
      /></a>
      <nav aria-label="Main">
        <a
          mat-button
          routerLink="/jobs"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          >Jobs</a
        >
        <a
          mat-button
          routerLink="/profile"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          >Profile</a
        >
      </nav>
      <span class="spacer"></span>
      @if (auth.session.value()?.isDemo) {
        <span class="demo hp-mono" title="Sample data and canned AI answers"
          >DEMO</span
        >
      }
      <button mat-button type="button" [matMenuTriggerFor]="account">
        {{ auth.displayName() }}
        <mat-icon fontSet="material-symbols-rounded" iconPositionEnd
          >expand_more</mat-icon
        >
      </button>
      <mat-menu #account="matMenu">
        <button mat-menu-item type="button" (click)="signOut()">
          Sign out
        </button>
      </mat-menu>
    </mat-toolbar>
    <main class="content">
      <router-outlet />
    </main>
  `,
  styles: `
    .bar {
      position: sticky;
      top: 0;
      z-index: 2;
      gap: 16px;
      background: var(--hp-paper);
      border-bottom: 1px solid var(--hp-paper-200);
    }
    .home {
      display: inline-flex;
      text-decoration: none;
    }
    .spacer {
      flex: 1;
    }
    .active {
      background: var(--hp-amber-100);
    }
    .demo {
      font-size: 12px;
      letter-spacing: 0.12em;
      padding: 4px 8px;
      border-radius: 999px;
      background: var(--hp-amber-100);
      color: var(--hp-ink-950);
    }
    .content {
      max-width: 960px;
      margin: 0 auto;
      padding: 32px 24px 96px;
    }
  `,
})
export class Shell {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/sign-in');
  }
}
