import { NgTemplateOutlet } from '@angular/common'
import {
  afterNextRender,
  Component,
  ContentChild,
  effect,
  type ElementRef,
  inject,
  Injector,
  Input,
  signal,
  type TemplateRef,
  ViewChild,
} from '@angular/core'
import { FormControl, ReactiveFormsModule, TouchedChangeEvent } from '@angular/forms'
import { type EditIntentValue, emptyEditIntentValue, startEditIntentValue } from '@letar/forms-core/edit-intent'
import { FieldBase } from '../core/field-base'

/** Поле явной замены значения с отдельным шаблоном редактора. */
@Component({
  selector: 'letar-field-edit-intent',
  standalone: true,
  imports: [NgTemplateOutlet, ReactiveFormsModule],
  template: `
    @if (control()) {
      <div class="letar-field" [attr.data-field-name]="name">
        <span class="letar-field__label" [id]="name + '-edit-intent-label'">{{ resolvedLabel() ?? name }}{{ isRequired() ? ' *' : '' }}</span>
        @if (isEdited()) {
          <div #editor>
            <ng-container *ngTemplateOutlet="editTemplate ?? defaultEditor; context: { $implicit: draft }" />
          </div>
          <button type="button" (click)="cancelEdit()">{{ cancelLabel }}</button>
        } @else {
          <span>{{ displayValue }}</span>
          <button #trigger type="button" [disabled]="disabled" (click)="startEdit()">{{ editLabel }}</button>
        }
        @if (hasError()) {
          <span class="letar-field__error" role="alert" [id]="name + '-edit-intent-error'">{{ errorMessage() }}</span>
        }
      </div>
    }
    <ng-template #defaultEditor>
      <input type="password" autocomplete="new-password" class="letar-field__control"
        [formControl]="draft" [attr.aria-labelledby]="name + '-edit-intent-label'"
        [attr.aria-invalid]="hasError() || null"
        [attr.aria-describedby]="hasError() ? name + '-edit-intent-error' : null" />
    </ng-template>
  `,
})
export class FieldEditIntentComponent<T = unknown> extends FieldBase {
  @Input({ required: true })
  displayValue!: string
  @Input({ required: true })
  emptyValue!: T
  @Input()
  editLabel = 'Заменить'
  @Input()
  cancelLabel = 'Оставить текущее'
  @Input()
  disabled = false

  @ContentChild('editTemplate')
  protected editTemplate?: TemplateRef<{ $implicit: FormControl<T | null> }>

  @ViewChild('editor')
  private editor?: ElementRef<HTMLElement>
  @ViewChild('trigger')
  private trigger?: ElementRef<HTMLButtonElement>

  private readonly injector = inject(Injector)
  protected readonly draft = new FormControl<T | null>(null)
  protected readonly isEdited = signal(false)

  constructor() {
    super()
    effect((onCleanup) => {
      const control = this.control()
      if (!control) {
        return
      }

      const sync = (value: EditIntentValue<T> | undefined) => {
        const editing = value?.isEdited === true
        this.isEdited.set(editing)
        const draftValue = editing ? value.value : null
        if (!Object.is(this.draft.value, draftValue)) {
          this.draft.setValue(draftValue, { emitEvent: false })
        }
      }
      sync(control.value)
      const valueChanges = control.valueChanges.subscribe(sync)
      const draftChanges = this.draft.events.subscribe((event) => {
        if (!this.isEdited()) {
          return
        }
        if (event instanceof TouchedChangeEvent && event.touched) {
          control.markAsTouched()
        }
      })
      const draftValues = this.draft.valueChanges.subscribe((value) => {
        if (this.isEdited()) {
          control.markAsDirty()
          control.setValue(startEditIntentValue(value))
        }
      })
      onCleanup(() => {
        valueChanges.unsubscribe()
        draftChanges.unsubscribe()
        draftValues.unsubscribe()
      })
    })
  }

  protected startEdit(): void {
    if (this.disabled) {
      return
    }
    this.draft.reset(this.emptyValue, { emitEvent: false })
    this.control()?.setValue(startEditIntentValue(this.emptyValue))
    afterNextRender(() => {
      this.editor?.nativeElement.querySelector<HTMLElement>(
        'input:not([type="hidden"]):enabled, textarea:enabled, select:enabled, [contenteditable="true"]',
      )?.focus()
    }, { injector: this.injector })
  }

  protected cancelEdit(): void {
    const control = this.control()
    control?.setValue(emptyEditIntentValue())
    control?.markAsUntouched()
    this.draft.reset(null, { emitEvent: false })
    afterNextRender(() => this.trigger?.nativeElement.focus(), { injector: this.injector })
  }
}
