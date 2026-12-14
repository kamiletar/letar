import { readExampleFile } from '@/components/code-file/read-example-file'
import { FieldsAllDemoContent } from './fields-all-demo'

export default function FieldsAllDemoPage() {
  const source = readExampleFile('apps/form-docs/src/app/demo/fields-all/fields-all-demo.tsx')
  return <FieldsAllDemoContent source={source} />
}
