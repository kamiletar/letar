import { NgTemplateOutlet } from '@angular/common'
import {
  Component,
  computed,
  ContentChild,
  effect,
  type ElementRef,
  inject,
  Injector,
  Input,
  type OnDestroy,
  type OnInit,
  runInInjectionContext,
  signal,
  type TemplateRef,
  untracked,
  ViewChild,
} from '@angular/core'
import type { FormControl } from '@angular/forms'
import { interpolate } from '@letar/forms-core/i18n'
import { getFieldMeta } from '@letar/forms-core/schema'
import {
  applyOptionOverlay,
  CREATE_OPTION_VALUE,
  type CreatedOption,
  createSearchMatcher,
  type FieldDeps,
  getOptionSearchText,
  getOptionText,
  groupOptions,
  isCreateOptionValue,
  isOptionEditable,
  type LoadOptionsFn,
  type LoadSelectedFn,
  mergeCreatedOptions,
  type SelectionActionContext,
  type SettleErrorInfo,
  shouldOfferCreate,
  type UpdatedOption,
} from '@letar/forms-core/uikit'
import { createDependentField, type DependentFieldState } from '../core/dependent-field'
import { FieldBase } from '../core/field-base'
import { createListboxPopup } from '../core/listbox-popup'
import { createOptionsLoader, type OptionsLoaderResult } from '../core/options-loader'
import { createSelectionActionsState, type SelectionActionsState } from '../core/selection-actions-state'
import type { FieldSelectOption, SelectEditSlot, SelectOptionRenderState } from './field-select.component'
import { selectionStrings } from './selection-strings'

export interface FieldComboboxOption extends FieldSelectOption {
  group?: string
  textValue?: string
}

interface IndexedOption {
  option: FieldComboboxOption
  index: number
}

interface LoadedOption {
  option: FieldComboboxOption
  depsKey: string
}

interface LoadedOptions {
  key: string
  options: FieldComboboxOption[]
}

@Component({
  selector: 'letar-field-combobox',
  standalone: true,
  imports: [NgTemplateOutlet],
  styles: [
    '.letar-field__combobox-popup { box-sizing: border-box; min-width: 100%; max-height: min(20rem, 50vh); overflow: auto; }',
  ],
  template: `
    @if (control(); as ctrl) {
      <div class="letar-field" [attr.data-field-name]="name">
        @if (resolvedLabel(); as label) {
          <label class="letar-field__label" [attr.for]="inputId">{{ label }}{{ isRequired() ? ' *' : '' }}</label>
        }
        <div class="letar-field__combobox">
          <input #trigger
            type="text"
            role="combobox"
            aria-autocomplete="list"
            autocomplete="off"
            class="letar-field__control"
            [id]="inputId"
            [attr.data-field-name]="name"
            [attr.aria-label]="resolvedLabel() ? null : name"
            [attr.aria-expanded]="popup.isOpen()"
            [attr.aria-controls]="popup.isOpen() ? listboxId : null"
            [attr.aria-activedescendant]="popup.activeDescendantId()"
            [attr.aria-required]="isRequired() || null"
            [attr.aria-invalid]="hasError() || null"
            [attr.aria-describedby]="hasError() ? errorId : (hintText() ? hintId : null)"
            [disabled]="disabled()"
            [value]="query() ?? displayText()"
            [placeholder]="effectivePlaceholder()"
            (input)="onInput($event)"
            (focus)="openPopup()"
            (click)="openPopup()"
            (keydown)="onKeydown($event)"
            (blur)="onBlur(ctrl, $event)"
          />
          @if (valueEditContext(); as edit) {
            <button type="button" class="letar-field__combobox-edit" [disabled]="edit.disabled"
              [attr.aria-label]="edit.ariaLabel" (mousedown)="$event.preventDefault()" (click)="edit.run()">{{ edit.label }}</button>
          }
          @if (popup.isOpen()) {
            <div #popupPanel class="letar-field__combobox-popup">
              @if (searchLoader.loading()) {
                <p role="status">Загрузка...</p>
              } @else if (searchLoader.error()) {
                <p role="status">Не удалось загрузить</p>
                <button type="button" (mousedown)="$event.preventDefault()" (click)="searchLoader.reload()">Повторить</button>
              } @else if (canSearch() && !visibleOptions().length) {
                <p role="status">{{ strings.empty }}</p>
              }
              <ul [id]="listboxId" class="letar-field__combobox-list" role="listbox"
                [attr.aria-label]="resolvedLabel() ?? name"
                [attr.aria-busy]="searchLoader.loading() || null">
                @for (group of optionGroups(); track $index) {
                  @if (group.label) {
                    <li role="presentation">
                      <span role="presentation">{{ group.label }}</span>
                      <ul role="group" [attr.aria-label]="group.label">
                        @for (entry of group.entries; track entry.option.value) {
                          <ng-container *ngTemplateOutlet="row; context: { $implicit: entry }" />
                        }
                      </ul>
                    </li>
                  } @else {
                    @for (entry of group.entries; track entry.option.value) {
                      <ng-container *ngTemplateOutlet="row; context: { $implicit: entry }" />
                    }
                  }
                }
              </ul>
            </div>
          }
        </div>
        @if (hintText(); as hint) {
          <span [id]="hintId" class="letar-field__combobox-depends-hint">{{ hint }}</span>
        }
        @if (dependent.active()) {
          <span class="letar-field__sr-only" aria-live="polite" aria-atomic="true">{{ clearedMessage() }}</span>
        }
        @if (hasError()) {
          <span [id]="errorId" class="letar-field__error" role="alert">{{ errorMessage() }}</span>
        }
        @if (actions.settleFailure(); as failure) {
          <p role="status" data-settle-error>{{ strings.settleError }} «{{ failure.label }}»</p>
        }
      </div>
    }
    <ng-template #row let-entry>
      <li
        role="option"
        class="letar-field__combobox-option"
        [id]="popup.optionId(entry.index)"
        [attr.aria-selected]="entry.option.value === displayValue()"
        [attr.aria-disabled]="entry.option.disabled || null"
        [attr.aria-busy]="entry.option.pending || null"
        [attr.data-pending]="entry.option.pending || null"
        [attr.data-active]="entry.index === popup.activeIndex() || null"
        (mousedown)="$event.preventDefault()"
        (click)="popup.selectIndex(entry.index)"
      >@if (isCreateOption(entry.option)) { {{ entry.option.label }} } @else {
        <ng-container *ngTemplateOutlet="optionTemplate ?? defaultOption; context: {
          $implicit: entry.option,
          state: { selected: entry.option.value === displayValue(), active: entry.index === popup.activeIndex() },
          edit: optionEditContext(entry.option)
        }" />
      }</li>
    </ng-template>
    <ng-template #defaultOption let-option let-edit="edit">{{ option.label }}@if (option.description) {
      <span class="letar-field__combobox-option-description">{{ option.description }}</span>
    }@if (edit) {
      <button type="button" tabindex="-1" class="letar-field__combobox-edit"
        [disabled]="edit.disabled" [attr.aria-label]="edit.ariaLabel"
        (click)="$event.stopPropagation(); edit.run()">{{ edit.label }}</button>
    }</ng-template>
  `,
})
export class FieldComboboxComponent<TData = FieldComboboxOption> extends FieldBase implements OnInit, OnDestroy {
  @Input()
  options: FieldComboboxOption[] = []
  @Input()
  loadOptions?: LoadOptionsFn<TData>
  @Input()
  loadSelected?: LoadSelectedFn<TData>
  @Input()
  getLabel?: (item: TData) => string
  @Input()
  getValue?: (item: TData) => string | number
  @Input()
  getTextValue?: (item: TData) => string | undefined
  @Input()
  getDescription?: (item: TData) => string | undefined
  @Input()
  getGroup?: (item: TData) => string | undefined
  @Input()
  getDisabled?: (item: TData) => boolean | undefined
  @Input()
  getEditable?: (item: TData) => boolean | undefined
  @Input()
  getPending?: (item: TData) => boolean | undefined
  @Input()
  minChars?: number
  @Input()
  debounce = 300
  @Input()
  onLoadError?: (error: unknown) => void
  @Input()
  renderValue?: (option: FieldComboboxOption) => string
  @Input()
  onCreate?: (search: string, context: SelectionActionContext) => Promise<CreatedOption | null>
  @Input()
  onUpdate?: (option: FieldComboboxOption, context: SelectionActionContext) => Promise<UpdatedOption | null>
  @Input()
  onSettleError?: (info: SettleErrorInfo) => void
  @Input()
  settleTimeout?: number
  @Input()
  createLabel?: string
  @Input()
  createItem?: boolean
  @Input()
  dependsOn?: string | readonly string[]
  @Input()
  depsReady?: (deps: FieldDeps) => boolean
  @Input()
  clearOnParentChange?: boolean
  @Input()
  disableWhenParentEmpty?: boolean
  @Input()
  placeholderWhenDisabled?: string

  @ContentChild('optionTemplate')
  optionTemplate?: TemplateRef<
    { $implicit: FieldComboboxOption; state: SelectOptionRenderState; edit: SelectEditSlot | null }
  >

  private readonly injector = inject(Injector)
  private readonly idBase = `letar-field-combobox-${crypto.randomUUID()}`
  protected readonly inputId = `${this.idBase}-input`
  protected readonly listboxId = `${this.idBase}-listbox`
  protected readonly hintId = `${this.idBase}-hint`
  protected readonly errorId = `${this.idBase}-error`
  protected readonly strings = selectionStrings
  protected readonly query = signal<string | null>(null)
  private readonly selectedValue = signal<string | undefined>(undefined)
  private readonly formValues = signal<Record<string, unknown>>({})
  private readonly controlDisabled = signal(false)
  private readonly inputVersion = signal(0)
  private readonly remembered = signal<LoadedOption | undefined>(undefined)
  private trigger?: HTMLInputElement
  private panel?: HTMLElement
  protected dependent!: DependentFieldState<FieldDeps>
  protected actions!: SelectionActionsState
  protected searchLoader!: OptionsLoaderResult<LoadedOptions>
  private selectedLoader!: OptionsLoaderResult<LoadedOption>
  private readonly searchKey = computed(() =>
    JSON.stringify([this.inputVersion(), this.dependent.depsKey(), this.searchText()])
  )

  protected readonly popup = createListboxPopup({
    idBase: this.idBase,
    typeAhead: false,
    options: () =>
      this.optionGroups().flatMap((group) =>
        group.entries.map(({ option }) => ({ ...option, disabled: !!option.disabled || !!option.pending }))
      ),
    selectedValue: () => this.displayValue(),
    onSelect: (option) => {
      if (this.isCreateOption(option)) {
        this.runCreate()
      } else {
        this.remembered.set({ option, depsKey: this.dependent.depsKey() })
        this.selectValue(option.value)
      }
    },
    onClose: () => this.query.set(null),
  })

  @ViewChild('trigger')
  set triggerRef(ref: ElementRef<HTMLInputElement> | undefined) {
    this.trigger = ref?.nativeElement
    this.popup.attachTrigger(this.trigger ?? null)
  }

  @ViewChild('popupPanel')
  set panelRef(ref: ElementRef<HTMLElement> | undefined) {
    this.panel = ref?.nativeElement
    this.popup.attachFloating(this.panel ?? null)
  }

  override ngOnChanges(): void {
    super.ngOnChanges()
    this.inputVersion.update((version) => version + 1)
  }

  ngOnInit(): void {
    runInInjectionContext(this.injector, () => {
      this.dependent = createDependentField({
        fullPath: this.name,
        dependsOn: () => {
          this.inputVersion()
          return this.dependsOn
        },
        values: this.formValues,
        depsReady: this.depsReady,
        getParentLabel: (path) => {
          const schema = this.formRoot.schema()
          return this.formRoot.labels.get(path) ?? (schema ? getFieldMeta(schema, path).ui?.title : undefined)
        },
        dependents: this.formRoot.dependents,
        setValue: (value) => this.control()?.setValue(value),
        clearOnParentChange: this.clearOnParentChange,
        disableWhenParentEmpty: this.disableWhenParentEmpty,
      })

      this.searchLoader = createOptionsLoader(
        async (context) => {
          const load = this.loadOptions
          const search = this.searchText()
          const key = this.searchKey()
          if (!load) {
            return []
          }
          const records = await this.waitForSearch(load, search, context)
          return [{ key, options: records.map((record) => this.toOption(record)) }]
        },
        this.searchKey,
        { keepPrevious: false, fieldDeps: this.dependent.deps, enabled: () => this.canLoadSearch() },
      )

      this.actions = createSelectionActionsState({
        appOptions: () => this.baseOptions(),
        value: this.selectedValue,
        deps: this.dependent.deps,
        depsKey: this.dependent.depsKey,
        settleTimeout: this.settleTimeout,
        onSettleError: this.onSettleError ? (info) => this.onSettleError?.(info) : undefined,
      })
      this.actions.setControl({ close: () => this.popup.closePopup(), focusTrigger: () => this.trigger?.focus() })
      effect(() => this.actions.sync())

      this.selectedLoader = createOptionsLoader(
        async (context) => {
          const value = this.selectedValue()
          const depsKey = this.dependent.depsKey()
          if (!value || !this.loadSelected) {
            return []
          }
          const record = await this.loadSelected(value, context)
          return record === null ? [] : [{ option: this.toOption(record), depsKey }]
        },
        computed(() => JSON.stringify([this.inputVersion(), this.dependent.depsKey(), this.selectedValue()])),
        {
          keepPrevious: false,
          fieldDeps: this.dependent.deps,
          enabled: computed(() => {
            this.inputVersion()
            const value = this.selectedValue()
            return !!this.loadSelected && this.dependent.ready() && !!value
              && !this.baseOptions().some((option) => option.value === value)
              && this.rememberedOption()?.value !== value
          }),
        },
      )

      effect((onCleanup) => {
        const ctrl = this.control()
        if (!ctrl) {
          return
        }
        const sync = () => {
          this.selectedValue.set(ctrl.value === null || ctrl.value === undefined ? undefined : String(ctrl.value))
          this.controlDisabled.set(ctrl.disabled)
        }
        sync()
        const subscription = ctrl.events.subscribe(sync)
        onCleanup(() => subscription.unsubscribe())
      })
      effect((onCleanup) => {
        const sync = () => this.formValues.set(this.formRoot.form.getRawValue())
        sync()
        const subscription = this.formRoot.form.valueChanges.subscribe(sync)
        onCleanup(() => subscription.unsubscribe())
      })
      effect((onCleanup) => {
        const label = this.resolvedLabel()
        if (label) {
          this.formRoot.labels.set(this.name, label)
          onCleanup(() => {
            if (this.formRoot.labels.get(this.name) === label) {
              this.formRoot.labels.delete(this.name)
            }
          })
        }
      })
      effect(() => {
        if (this.disabled()) {
          this.popup.closePopup()
        }
      })
      effect(() => {
        const loaded = this.selectedLoader.options()[0]
        const value = this.selectedValue()
        const depsKey = this.dependent.depsKey()
        const match = this.baseOptions().find((option) => option.value === value)
        if (match && this.loadOptions) {
          this.remembered.set({ option: match, depsKey })
        } else if (loaded?.option.value === value && loaded?.depsKey === depsKey) {
          this.remembered.set(loaded)
        }
      })
      effect(() => {
        this.optionGroups()
        untracked(() => {
          if (this.popup.isOpen()) {
            this.popup.resetActive()
          }
        })
      })
      effect(() => {
        const error = this.searchLoader.error() ?? this.selectedLoader.error()
        if (error) {
          untracked(() => this.onLoadError?.(error))
        }
      })
    })
  }

  ngOnDestroy(): void {
    this.popup.destroy()
  }

  private waitForSearch(
    load: LoadOptionsFn<TData>,
    search: string,
    context: Parameters<LoadOptionsFn<TData>>[1],
  ): Promise<TData[]> {
    if (this.debounce <= 0) {
      return load(search, context)
    }
    const { signal: abortSignal } = context
    return new Promise((resolve, reject) => {
      const cancel = () => {
        clearTimeout(timer)
        reject(abortSignal.reason)
      }
      const timer = setTimeout(() => {
        abortSignal.removeEventListener('abort', cancel)
        Promise.resolve().then(() => load(search, context)).then(resolve, reject)
      }, this.debounce)
      abortSignal.addEventListener('abort', cancel, { once: true })
    })
  }

  private toOption(item: TData): FieldComboboxOption {
    const defaults = item as Partial<FieldComboboxOption> | null
    const value = String(this.getValue?.(item) ?? defaults?.value ?? '')
    return {
      value,
      label: this.getLabel?.(item) ?? defaults?.label ?? value,
      textValue: this.getTextValue?.(item) ?? defaults?.textValue,
      description: this.getDescription?.(item) ?? defaults?.description,
      group: this.getGroup?.(item) ?? defaults?.group,
      disabled: this.getDisabled?.(item) ?? defaults?.disabled,
      editable: this.getEditable?.(item) ?? defaults?.editable,
      pending: this.getPending?.(item) ?? defaults?.pending,
      data: item,
    }
  }

  protected disabled(): boolean {
    return this.controlDisabled() || this.dependent.blocked()
  }

  protected openPopup(): void {
    if (!this.disabled()) {
      this.popup.openPopup()
    }
  }

  protected onInput(event: Event): void {
    if (this.disabled()) {
      return
    }
    this.query.set((event.target as HTMLInputElement).value)
    this.openPopup()
    this.popup.resetActive()
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled() || event.isComposing || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) {
      return
    }
    if (event.key === 'Escape' && this.popup.isOpen()) {
      event.stopPropagation()
    }
    this.popup.onKeydown(event)
    if (this.popup.isOpen() && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      const id = this.popup.activeDescendantId()
      if (id) {
        this.panel?.ownerDocument.getElementById(id)?.scrollIntoView?.({ block: 'nearest' })
      }
    }
  }

  protected onBlur(ctrl: FormControl, event: FocusEvent): void {
    if (!this.panel?.contains(event.relatedTarget as Node | null)) {
      this.popup.closePopup()
      ctrl.markAsTouched()
    }
  }

  private searchText(): string {
    return (this.query() ?? '').trim()
  }

  protected canSearch(): boolean {
    return this.searchText().length >= (this.minChars ?? (this.loadOptions ? 1 : 0))
  }

  private canLoadSearch(): boolean {
    return !!this.loadOptions && this.popup.isOpen() && this.canSearch() && this.dependent.ready() && !this.disabled()
  }

  private baseOptions(): readonly FieldComboboxOption[] {
    this.inputVersion()
    if (!this.loadOptions) {
      return this.options
    }
    const result = this.searchLoader.options()[0]
    return result?.key === this.searchKey() ? result.options : []
  }

  private readonly mergedOptions = computed(() => {
    const options = this.baseOptions()
    const base = this.actions.hasOwnCreatePending() ? options.filter((option) => !option.pending) : options
    const edited = applyOptionOverlay(base, this.actions.overlay())
    const created = this.actions.createdOptions().map((option) => ({ ...option, value: String(option.value) }))
    return mergeCreatedOptions(edited, created)
  })

  protected readonly visibleOptions = computed((): FieldComboboxOption[] => {
    this.inputVersion()
    if (!this.canSearch() || this.searchLoader.error()) {
      return []
    }
    const search = this.searchText()
    const merged = this.mergedOptions()
    const remote = this.loadOptions ? new Set(this.baseOptions().map((option) => option.value)) : undefined
    const matches = createSearchMatcher(search)
    const visible = matches
      ? merged.filter((option) => remote?.has(option.value) || matches(getOptionSearchText(option)))
      : merged
    if (
      !this.searchLoader.loading() && this.createItem !== false && this.onCreate && search
      && shouldOfferCreate(search, merged.map(getOptionText))
    ) {
      return [...visible, {
        value: CREATE_OPTION_VALUE,
        label: `+ ${this.createLabel ?? this.strings.createVerb} «${search}»`,
        disabled: this.actions.pending(),
      }]
    }
    return visible
  })

  protected readonly optionGroups = computed((): { label: string; entries: IndexedOption[] }[] => {
    const visible = this.visibleOptions()
    const groups = groupOptions(visible.filter((option) => !this.isCreateOption(option)))
    if (!groups) {
      return [{ label: '', entries: visible.map((option, index) => ({ option, index })) }]
    }
    const createOption = visible.find((option) => this.isCreateOption(option))
    let index = 0
    const rows = Array.from(groups, ([label, options]) => ({
      label,
      entries: options.map((option) => ({ option, index: index++ })),
    }))
    if (createOption) {
      rows.push({ label: '', entries: [{ option: createOption, index }] })
    }
    return rows
  })

  protected isCreateOption(option: FieldComboboxOption): boolean {
    return isCreateOptionValue(option.value)
  }

  protected displayValue(): string | undefined {
    return this.actions.pendingSelection() ?? this.selectedValue()
  }

  private rememberedOption(): FieldComboboxOption | undefined {
    const cached = this.remembered()
    return cached?.depsKey === this.dependent.depsKey() ? cached.option : undefined
  }

  private selectedOption(): FieldComboboxOption | undefined {
    const value = this.displayValue()
    const fromOptions = this.mergedOptions().find((option) => option.value === value)
    const remembered = this.rememberedOption()
    const fallback = remembered ? applyOptionOverlay([remembered], this.actions.overlay())[0] : undefined
    return fromOptions ?? (fallback?.value === value ? fallback : undefined)
  }

  protected displayText(): string {
    const option = this.selectedOption()
    return option ? this.renderValue?.(option) || getOptionText(option) : this.selectedValue() ?? ''
  }

  protected optionEditContext(
    option: FieldComboboxOption,
    scope: 'value' | 'option' = 'option',
  ): SelectEditSlot | null {
    if (!this.onUpdate || !isOptionEditable(option, true) || option.disabled || option.pending) {
      return null
    }
    return {
      run: () => this.runEdit(option, scope),
      disabled: this.disabled() || this.actions.pending(),
      label: this.strings.edit,
      ariaLabel: `${this.strings.edit}: ${getOptionText(option)}`,
    }
  }

  protected valueEditContext(): SelectEditSlot | null {
    const option = this.selectedOption()
    return option ? this.optionEditContext(option, 'value') : null
  }

  protected hintText(): string | null {
    return this.dependent.blocked()
      ? interpolate(this.strings.dependsOnHint, { parent: this.dependent.missingParentLabels().join('», «') })
      : null
  }

  protected effectivePlaceholder(): string {
    const hint = this.hintText()
    return (hint ? this.placeholderWhenDisabled ?? hint : this.resolvedPlaceholder()) ?? this.strings.searchPlaceholder
  }

  protected clearedMessage(): string {
    const cleared = this.dependent.cleared()
    return cleared
      ? interpolate(this.strings.dependentCleared, {
        field: this.resolvedLabel() ?? this.name,
        parent: cleared.parentLabel,
      })
      : ''
  }

  private selectValue(value: string): void {
    const ctrl = this.control()
    ctrl?.setValue(value)
    ctrl?.markAsDirty()
    ctrl?.markAsTouched()
  }

  private runCreate(): void {
    const onCreate = this.onCreate
    const search = this.searchText()
    if (!onCreate || this.disabled()) {
      return
    }
    this.actions.run({
      scope: 'option',
      kind: 'create',
      call: (context) => onCreate(search, context),
      apply: (created, info) => {
        this.actions.addCreatedOption(created)
        if (!info.optimistic || info.selectionHeld) {
          this.selectValue(String(created.value))
        }
      },
    })
  }

  private runEdit(option: FieldComboboxOption, scope: 'value' | 'option'): void {
    const onUpdate = this.onUpdate
    const depsKey = this.dependent.depsKey()
    if (!onUpdate || this.disabled()) {
      return
    }
    this.actions.run({
      scope,
      kind: 'edit',
      fromValue: option.value,
      call: (context) => onUpdate(option, context),
      apply: (result) => {
        this.actions.recordEdit(option.value, result)
        if (this.selectedValue() === option.value) {
          const edited = { ...option, ...result, value: String(result.value), textValue: undefined }
          this.remembered.set({ option: edited, depsKey })
          if (edited.value !== option.value) {
            this.selectValue(edited.value)
          }
        }
      },
    })
  }
}
