import { AuthShell } from "@/components/auth/auth-shell"
import { SigninForm } from "@/components/auth/signin-form"


const SigninPage = () => {
  return (
    <AuthShell>
      <SigninForm />
    </AuthShell>
  )
}

export default SigninPage
