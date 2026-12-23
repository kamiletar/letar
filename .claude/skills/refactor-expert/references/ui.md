## Типы рефакторинга

### 1. React компоненты

**Extract Component:**

```tsx
// ❌ До: монолит
function ProductPage({ product }) {
  return (
    <Box>
      <Image src={product.image} />
      <Text>{product.name}</Text>
      <Text>{product.price}</Text>
      <Button>В корзину</Button>
    </Box>
  )
}

// ✅ После: композиция
function ProductPage({ product }) {
  return (
    <Box>
      <ProductImage src={product.image} alt={product.name} />
      <ProductInfo product={product} />
      <AddToCartButton productId={product.id} />
    </Box>
  )
}
```

**Server vs Client Components:**

```tsx
// ❌ До: 'use client' без необходимости
'use client'
function StaticList({ items }) {
  return (
    <ul>
      {items.map((i) => <li key={i.id}>{i.name}</li>)}
    </ul>
  )
}

// ✅ После: Server Component (по умолчанию)
function StaticList({ items }) {
  return (
    <ul>
      {items.map((i) => <li key={i.id}>{i.name}</li>)}
    </ul>
  )
} // ✅ 'use client' только когда нужны хуки/события

'use client'
function InteractiveList({ items }) {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <ul>
      {items.map((i) => (
        <li key={i.id} onClick={() => setSelected(i.id)}>
          {i.name} {selected === i.id && '✓'}
        </li>
      ))}
    </ul>
  )
}
```

### 2. Chakra UI v3 миграция

```tsx
// ❌ Chakra v2 API
<Button isLoading isDisabled colorScheme="blue">
<Stack spacing={4}>
<Modal isOpen={isOpen} onClose={onClose}>

// ✅ Chakra v3 API
<Button loading disabled colorPalette="blue">
<Stack gap={4}>
<Dialog.Root open={open} onOpenChange={setOpen}>
  <Dialog.Backdrop />
  <Dialog.Positioner>
    <Dialog.Content>
      <Dialog.Header />
      <Dialog.Body />
      <Dialog.Footer />
    </Dialog.Content>
  </Dialog.Positioner>
</Dialog.Root>
```

### 3. Compound Components

```tsx
// ❌ Монолитный
<Card title="Заголовок" description="Описание" footer={<Button>Действие</Button>} />

// ✅ Compound
<Card.Root>
  <Card.Header>
    <Card.Title>Заголовок</Card.Title>
    <Card.Description>Описание</Card.Description>
  </Card.Header>
  <Card.Body>Контент</Card.Body>
  <Card.Footer><Button>Действие</Button></Card.Footer>
</Card.Root>
```

### 4. Хуки и логика

**Extract Custom Hook:**

```tsx
// ❌ До: логика в компоненте
function ProductList() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then(setProducts)
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  if (loading) { return <Spinner /> }
  if (error) { return <Text color="red">{error.message}</Text> }
  return <List items={products} />
}

// ✅ После: кастомный хук
function useProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then(setProducts)
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  return { products, loading, error }
}

function ProductList() {
  const { products, loading, error } = useProducts()

  if (loading) { return <Spinner /> }
  if (error) { return <Text color="red">{error.message}</Text> }
  return <List items={products} />
}
```
