import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { Logo } from '../../ui/logo';
import { AuthService } from './auth.service';

@Component({
  selector: 'hp-sign-in-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, Logo],
  template: `
    <main class="card">
      <hp-logo [size]="56" />
      <h1>Locate the roles worth it. Land them.</h1>
      <p class="hp-muted">
        A daily shortlist of well-matched roles in Poland and the Baltics, each
        scored against your CV.
      </p>
      <div class="actions">
        <button
          mat-flat-button
          type="button"
          [disabled]="busy()"
          (click)="run(auth.signInWithGoogle.bind(auth))"
        >
          Sign in with Google
        </button>
        <button
          mat-stroked-button
          type="button"
          [disabled]="busy()"
          (click)="run(auth.signInAsDemo.bind(auth))"
        >
          Try the demo
        </button>
      </div>
      <p class="hp-muted small">
        The demo uses sample data and canned AI answers, so nothing you do there
        costs anything.
      </p>
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
    </main>
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      min-height: 100vh;
      padding: 24px;
      box-sizing: border-box;
    }
    .card {
      max-width: 460px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    h1 {
      font: var(--mat-sys-headline-medium);
      font-weight: 700;
      letter-spacing: -0.02em;
      margin: 8px 0 0;
    }
    p {
      margin: 0;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 8px;
    }
    .small {
      font: var(--mat-sys-body-small);
    }
    .error {
      color: var(--hp-rose);
    }
  `,
})
export class SignInPage {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async run(signIn: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await signIn();
      await this.router.navigateByUrl('/');
    } catch {
      this.error.set('Sign-in did not complete. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }
}
