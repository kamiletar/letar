### 4. Server Actions

**Улучшение структуры:**

```tsx
// ❌ До: всё в одном файле
// page.tsx
async function createProduct(data) {
  'use server'
  const parsed = ProductSchema.safeParse(data)
  if (!parsed.success) { return { error: parsed.error } }
  await db.product.create({ data: parsed.data })
  revalidatePath('/products')
} // ✅ После: выделено в _actions/
// _actions/create-product.ts

'use server'

import { getEnhancedPrisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { CreateProductSchema } from '../_schemas/product.schema'

export async function createProduct(data: unknown) {
  const parsed = CreateProductSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.flatten() }
  }

  const db = await getEnhancedPrisma()
  await db.product.create({ data: parsed.data })

  revalidatePath('/products')
  return { success: true }
}
```

### 5. Zod схемы

```tsx
// ❌ До: разбросаны по файлам
const schema = z.object({ name: z.string() })

// ✅ После: централизованы в _schemas/
// _schemas/product.schema.ts
import { z } from 'zod/v4'

export const ProductBaseSchema = z.object({
  name: z.string().min(2, 'Минимум 2 символа').max(100),
  price: z.number().positive('Цена должна быть положительной'),
  categoryId: z.string().cuid(),
})

// Всегда .strip() для удаления лишних полей
export const CreateProductSchema = ProductBaseSchema.strip()

export const UpdateProductSchema = ProductBaseSchema.partial().strip()

export type CreateProductInput = z.infer<typeof CreateProductSchema>
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>
```

### 6. ZenStack модели

```zmodel
// ❌ До: без access policies
model Product {
  id    String @id @default(cuid())
  name  String
  price Decimal
}

// ✅ После: с политиками и @meta (основной синтаксис с Фазы 3 zenstack-form-plugin v3.0.0;
// legacy /// @form.*-комментарии убраны в plugin v4.0.0)
model Product {
  id    String @id @default(cuid())

  name  String @meta("form.title", "Название") @meta("form.placeholder", "Введите название товара")

  price Decimal @meta("form.title", "Цена") @meta("form.fieldType", "currency")

  internalCode String? @meta("form.exclude", true)

  // Access policies
  @@allow('read', true)
  @@allow('create', auth().role == 'ADMIN')
  @@allow('update', auth().role == 'ADMIN')
  @@allow('delete', auth().role == 'ADMIN')
}
```

### 7. Импорты

```tsx
// ❌ До: неправильные импорты
import { useForm } from '@tanstack/react-form'
import { z } from 'zod'

// ✅ После: правильные импорты проекта
import { ProductFormSchema } from '@/generated/form-schemas/Product.form'
import { getEnhancedPrisma } from '@/lib/db'
import { ChakraFormField, FormGroup, useAppForm } from '@letar/forms'
import { z } from 'zod/v4'
```
