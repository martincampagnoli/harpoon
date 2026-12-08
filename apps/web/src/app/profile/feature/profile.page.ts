import {
  ChangeDetectionStrategy,
  Component,
  inject,
  linkedSignal,
  type OnInit,
} from '@angular/core';
import { form, FormRoot, validateStandardSchema } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { UpdateProfileRequestSchema } from '@harpoon/contracts';
import {
  ProfileFormSchema,
  toProfileForm,
  toRequestInput,
} from '../data-access/profile-form.model';
import { ProfileStore } from '../data-access/profile.store';
import { BasicsSection } from '../ui/basics.section';
import { ExperienceSection } from '../ui/experience.section';
import { LanguagesEducationSection } from '../ui/languages-education.section';
import { PreferencesSection } from '../ui/preferences.section';
import { SkillsSection } from '../ui/skills.section';

@Component({
  selector: 'hp-profile-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ProfileStore],
  imports: [
    BasicsSection,
    ExperienceSection,
    FormRoot,
    LanguagesEducationSection,
    MatButtonModule,
    MatProgressBarModule,
    MatSnackBarModule,
    PreferencesSection,
    SkillsSection,
  ],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
})
export class ProfilePage implements OnInit {
  protected readonly store = inject(ProfileStore);
  private readonly snackBar = inject(MatSnackBar);

  /** Resets to the stored profile whenever it loads or is saved. */
  protected readonly model = linkedSignal(() =>
    toProfileForm(this.store.profile()),
  );

  protected readonly form = form(
    this.model,
    (path) => validateStandardSchema(path, ProfileFormSchema),
    {
      submission: {
        action: async () => {
          const body = UpdateProfileRequestSchema.parse(
            toRequestInput(this.model()),
          );
          if (await this.store.save(body)) {
            this.snackBar.open('Profile saved', undefined, { duration: 3000 });
          }
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    void this.store.load();
  }

  protected discard(): void {
    this.model.set(toProfileForm(this.store.profile()));
  }
}
