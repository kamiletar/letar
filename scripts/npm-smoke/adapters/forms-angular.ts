import '@angular/compiler'
import { Component } from '@angular/core'
import { AppFormComponent, FieldCityComponent, FieldNumberComponent } from '@letar/forms-angular'
import { z } from 'zod/v4'

@Component({
  selector: 'smoke-app',
  standalone: true,
  imports: [AppFormComponent, FieldCityComponent, FieldNumberComponent],
  template: `<letar-app-form [schema]="schema" [initialValue]="initial">
    <letar-field-number name="qty" [min]="1" [step]="2" />
    <letar-field-city name="city" source="dictionary" />
  </letar-app-form>`,
})
export class ConsumerComponent {
  readonly schema = z.object({ qty: z.number(), city: z.string() })
  readonly initial = { qty: 3, city: 'Москва' }
}
