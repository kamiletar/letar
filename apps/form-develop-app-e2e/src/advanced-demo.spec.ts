import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

test.describe('Advanced Fields Demo', () => {
  /**
   * Helper to get field by data-field-name attribute
   */
  function getField(page: Page, fieldName: string) {
    return page.locator(`[data-field-name="${fieldName}"]`)
  }

  function getAppointmentInputs(page: Page) {
    return {
      dateInput: page.getByRole('textbox', { name: /^Appointment (Date|Дата)$/ }),
      timeInput: page.getByRole('textbox', { name: /^Appointment (Time|Время)$/ }),
    }
  }

  test.beforeEach(async ({ page }) => {
    await page.goto('/advanced-demo')
    // Подсказка появляется только после подключения обработчиков формы.
    const address = getField(page, 'address')
    await expect(async () => {
      await address.clear()
      await address.fill('123')
      await expect(page.getByText('123 Example Street', { exact: true })).toBeVisible({ timeout: 1000 })
    }).toPass({ timeout: 10000 })
    await address.clear()
  })

  test('should display all advanced fields', async ({ page }) => {
    // Address fields
    await expect(getField(page, 'address')).toBeVisible()
    await expect(getField(page, 'addressSimple')).toBeVisible()

    // Duration fields
    await expect(getField(page, 'duration-hours')).toBeVisible()
    await expect(getField(page, 'duration-mins')).toBeVisible()
    await expect(getField(page, 'durationMinutes')).toBeVisible()

    // DateTimePicker fields
    await expect(getAppointmentInputs(page).dateInput).toBeVisible()
    await expect(getField(page, 'eventStart-date')).toBeVisible()
  })

  test('should display section headings', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Address Fields' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Duration Fields' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'DateTimePicker Fields' })).toBeVisible()
  })

  // Address Tests
  test('should allow typing in address field', async ({ page }) => {
    const addressField = getField(page, 'address')

    await addressField.click()
    await addressField.fill('Moscow, Tverskaya')

    const value = addressField
    await expect(value).toHaveValue('Moscow, Tverskaya')
  })

  test('should allow typing in simple address field', async ({ page }) => {
    const addressField = getField(page, 'addressSimple')

    await addressField.click()
    await addressField.fill('123 Main Street, New York')

    const value = addressField
    await expect(value).toHaveValue('123 Main Street, New York')
  })

  // Duration Tests
  test('should display duration in HH:MM format', async ({ page }) => {
    await expect(getField(page, 'duration-hours')).toHaveValue(/^0?1$/)
    await expect(getField(page, 'duration-mins')).toHaveValue(/^0{1,2}$/)
  })

  test('should allow editing duration', async ({ page }) => {
    const hours = getField(page, 'duration-hours')
    const minutes = getField(page, 'duration-mins')
    await hours.locator('..').getByRole('button', { name: 'increment value' }).click()
    const incrementMinutes = minutes.locator('..').getByRole('button', { name: 'increment value' })
    await incrementMinutes.click()
    await incrementMinutes.click()
    await expect(hours).toHaveValue(/^0?2$/)
    await expect(minutes).toHaveValue('30')
  })

  test('should display duration in minutes format', async ({ page }) => {
    const durationField = getField(page, 'durationMinutes')
    await expect(durationField).toBeVisible()

    // Default value is 30
    const value = await durationField.inputValue()
    expect(value).toMatch(/^\d+$/)
  })

  test('should allow editing duration in minutes', async ({ page }) => {
    const durationField = getField(page, 'durationMinutes')

    // Clear and type new value
    await durationField.click()
    await durationField.fill('')
    await durationField.fill('45')
    await durationField.blur()

    const value = durationField
    await expect(value).toHaveValue('45')
  })

  // DateTimePicker Tests
  test('should have date input in DateTimePicker', async ({ page }) => {
    // DateTimePicker has two inputs: date and time
    const { dateInput, timeInput } = getAppointmentInputs(page)

    await expect(dateInput).toBeVisible()
    await expect(timeInput).toBeVisible()
  })

  test('should allow selecting date and time', async ({ page }) => {
    // Find date and time inputs
    const { dateInput, timeInput } = getAppointmentInputs(page)

    // Set date
    await dateInput.fill('2025-01-15')
    // Set time
    await timeInput.fill('14:30')

    // Verify values
    await expect(dateInput).toHaveValue('2025-01-15')
    await expect(timeInput).toHaveValue('14:30')
  })

  // Form Submission Test
  test('should submit form with all values', async ({ page }) => {
    // Fill address
    const address = getField(page, 'address')
    await address.fill('123')
    await page.getByText('123 Example Street', { exact: true }).click()
    await expect(address).toHaveValue('123 Example Street')
    await address.fill('456 Test Street')
    await getField(page, 'addressSimple').fill('123 Test Street')

    // Duration fields already have default values

    // Fill appointment
    const { dateInput, timeInput } = getAppointmentInputs(page)
    await dateInput.fill('2025-01-15')
    await timeInput.fill('14:30')

    // Submit
    const submitButton = page.getByRole('button', { name: /submit/i })
    await submitButton.click()

    // Verify submitted data
    const submittedData = page.getByTestId('submitted-data')
    await expect(submittedData).toBeVisible({ timeout: 10000 })
    const data = JSON.parse(await submittedData.innerText())
    expect(data).toMatchObject({
      addressSimple: '123 Test Street',
      address: { value: '456 Test Street' },
    })
    expect(data.address).not.toHaveProperty('data')

    // Check that key fields are in the output
    await expect(submittedData).toContainText('"duration"')
    await expect(submittedData).toContainText('"appointmentAt"')
  })

  // Validation Tests
  test('should show error for duration below minimum', async ({ page }) => {
    await getField(page, 'duration-hours').locator('..').getByRole('button', { name: 'decrease value' }).click()

    // Submit to trigger validation
    const submitButton = page.getByRole('button', { name: /submit/i })
    await submitButton.click()

    // Error message should appear
    await expect(page.getByText(/minimum/i)).toBeVisible({ timeout: 5000 })
  })

  test('should show error for empty required appointment', async ({ page }) => {
    // appointmentAt is required
    // Try to submit without filling it
    const submitButton = page.getByRole('button', { name: /submit/i })
    await submitButton.click()

    // Error should appear for the required field
    await expect(page.getByText(/select date and time/i)).toBeVisible({ timeout: 5000 })
  })
})
