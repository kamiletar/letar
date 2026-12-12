import { EMAIL_SIGN_IN_DEFAULTS, emailSignIn } from '@letar/email-auth/server'
import { SignIn } from './sign-in'

export default function Page() {
  return <SignIn codeLength={EMAIL_SIGN_IN_DEFAULTS.otpLength} serverPlugin={emailSignIn.name} />
}
