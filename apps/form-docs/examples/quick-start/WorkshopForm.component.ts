import { Component, signal } from '@angular/core'
import { AppFormComponent, FieldStringComponent } from '@letar/forms-angular'
import { z } from 'zod'

@Component({
  selector: 'app-workshop-form',
  standalone: true,
  imports: [AppFormComponent, FieldStringComponent],
  template: `
    <letar-app-form [schema]="schema" [initialValue]="initialValue" (formSubmit)="submit($event)">
      <letar-field-string name="name" label="Name" />
      <button type="submit">Register</button>
    </letar-app-form>
    <p role="status">{{ submittedName() }}</p>
  `,
})
export class WorkshopFormComponent {
  readonly schema = z.object({ name: z.string().trim().min(2, 'Enter at least two characters') })
  readonly initialValue = { name: '' }
  readonly submittedName = signal('')

  submit(value: Record<string, unknown>): void {
    const parsed = this.schema.safeParse(value)
    this.submittedName.set(parsed.success ? parsed.data.name : '')
  }
}
