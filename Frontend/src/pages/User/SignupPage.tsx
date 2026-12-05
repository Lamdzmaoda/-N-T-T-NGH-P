import { AuthShell } from "@/components/auth/auth-shell"
import { SignupForm } from "@/components/auth/signup-form"

const SignupPage = () => {
  return (
    <AuthShell>
      <SignupForm />
    </AuthShell>
  )
}

export default SignupPage
