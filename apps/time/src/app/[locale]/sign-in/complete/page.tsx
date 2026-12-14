import { ReturnWithSession } from '@/app/_components/return-with-session'
import { auth, getSession } from '@/lib/auth'
import { localSessionDestination } from '@/lib/session-return'
import { redirect } from 'next/navigation'

export default async function SignInCompletePage(
  { searchParams }: { searchParams: Promise<{ next?: string | string[] }> },
) {
  const session = await getSession()
  if (!session) {
    redirect('/')
  }
  const origin = new URL((await auth.$context).baseURL).origin
  return <ReturnWithSession destination={localSessionDestination((await searchParams).next, origin)} />
}
