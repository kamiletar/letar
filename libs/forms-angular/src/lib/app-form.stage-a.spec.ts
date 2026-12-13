import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { beforeEach, describe, expect, it } from 'vitest'
import { FieldNumberComponent } from './fields/field-number.component'
import { StageAHostComponent } from './testing/stage-a-host.component'

describe('Stage A — 7 полей (Angular): NumberInput/Currency/Percentage/Slider/Rating/Hidden/Time', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    })
  })

  it('рендерят все поля с правильными нативными контролами', () => {
    const fixture = TestBed.createComponent(StageAHostComponent)
    fixture.detectChanges()
    const root = fixture.debugElement

    const numberInputs = root.queryAll(By.css('input[type="number"]'))
    expect(numberInputs).toHaveLength(4)
    expect(root.query(By.css('input[type="range"]')).nativeElement).toBeTruthy() // slider
    expect(root.queryAll(By.css('[role="radio"]'))).toHaveLength(5) // rating (count=5)
    expect(root.query(By.css('input[type="time"]')).nativeElement).toBeTruthy()
    // hidden не рендерит DOM вовсе
    expect(root.query(By.css('letar-field-hidden')).nativeElement.childNodes.length).toBe(0)
  })

  it('NumberInput валидирует по Zod-подсхеме (min)', () => {
    const fixture = TestBed.createComponent(StageAHostComponent)
    fixture.detectChanges()

    const input = fixture.debugElement.query(By.css('#amount')).nativeElement as HTMLInputElement
    input.value = '0'
    input.dispatchEvent(new Event('input'))
    input.dispatchEvent(new Event('blur'))
    fixture.detectChanges()

    const errors = fixture.debugElement.queryAll(By.css('.letar-field__error'))
    expect(errors.some((e) => e.nativeElement.textContent.includes('Минимум 1'))).toBe(true)
  })

  it('Number передаёт min/max/step как HTML-атрибуты, а контрол валидирует по Zod', () => {
    const fixture = TestBed.createComponent(StageAHostComponent)
    fixture.detectChanges()
    const field = fixture.debugElement.query(By.directive(FieldNumberComponent))
      .componentInstance as FieldNumberComponent
    const input = fixture.debugElement.query(By.css('#width')).nativeElement as HTMLInputElement
    expect([input.min, input.max, input.step]).toEqual(['2', '10', '0.5'])

    input.value = '1.5'
    input.dispatchEvent(new Event('input'))
    expect(field.control()?.value).toBe(1.5)
    expect(field.control()?.valid).toBe(true)

    input.value = '0.5'
    input.dispatchEvent(new Event('input'))
    expect(field.control()?.errors?.['zod']).toEqual({ message: 'Минимальная ширина 1' })

    fixture.componentInstance.widthMin = undefined
    fixture.detectChanges()
    expect(input.hasAttribute('min')).toBe(false)
  })

  it('Currency прокидывает currency атрибутом data-currency', () => {
    const fixture = TestBed.createComponent(StageAHostComponent)
    fixture.detectChanges()

    const input = fixture.debugElement.query(By.css('#price')).nativeElement as HTMLInputElement
    expect(input.getAttribute('data-currency')).toBe('USD')
  })

  it('Slider отображает текущее значение при showValue', () => {
    const fixture = TestBed.createComponent(StageAHostComponent)
    fixture.detectChanges()

    const valueEl = fixture.debugElement.query(By.css('.letar-field__slider-value'))
    expect(valueEl.nativeElement.textContent).toBe('50')

    const slider = fixture.debugElement.query(By.css('input[type="range"]')).nativeElement as HTMLInputElement
    slider.value = '80'
    slider.dispatchEvent(new Event('input'))
    fixture.detectChanges()

    expect(fixture.debugElement.query(By.css('.letar-field__slider-value')).nativeElement.textContent).toBe('80')
  })

  it('Rating выставляет значение по клику на звезду', () => {
    const fixture = TestBed.createComponent(StageAHostComponent)
    fixture.detectChanges()

    const stars = fixture.debugElement.queryAll(By.css('.letar-field__rating-star'))
    const thirdStar = stars[2].nativeElement as HTMLButtonElement
    thirdStar.click()
    fixture.detectChanges()

    expect(thirdStar.getAttribute('aria-checked')).toBe('true')
    expect(thirdStar.textContent).toBe('★')
  })

  it('Hidden передаёт своё value в состояние формы без рендера DOM-контрола', () => {
    const fixture = TestBed.createComponent(StageAHostComponent)
    fixture.detectChanges()

    const form = fixture.debugElement.query(By.css('form')).nativeElement as HTMLFormElement
    form.dispatchEvent(new Event('submit', { cancelable: true }))
    fixture.detectChanges()

    expect(fixture.componentInstance.lastSubmit?.['utm']).toBe('from-campaign')
  })

  it('Time рендерит нативный input[type="time"] с формконтролом', () => {
    const fixture = TestBed.createComponent(StageAHostComponent)
    fixture.detectChanges()

    const input = fixture.debugElement.query(By.css('#startTime')).nativeElement as HTMLInputElement
    input.value = '09:30'
    input.dispatchEvent(new Event('input'))
    fixture.detectChanges()

    const form = fixture.debugElement.query(By.css('form')).nativeElement as HTMLFormElement
    form.dispatchEvent(new Event('submit', { cancelable: true }))
    fixture.detectChanges()

    expect(fixture.componentInstance.lastSubmit?.['startTime']).toBe('09:30')
  })
})
