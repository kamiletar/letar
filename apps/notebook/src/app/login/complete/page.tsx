import { requireOwner } from '@/lib/owner'
import { ReturnWithSession } from './return-with-session'

export default async function LoginCompletePage() {
  await requireOwner()
  return <ReturnWithSession />
}
