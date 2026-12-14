import { SignupForm } from "@/components/auth/signup-form"
import "@/styles/auth/signin-page.css"

const SignupPage = () => {
  return (
    <main className="signin-page app-page-surface">
      <div className="signin-card signup-card">
        <div className="signin-card-visual" aria-hidden="true">
          <img src="/placeholderSignUp.png" alt="" />
          <p>Bắt đầu hành trình quản lý tài chính cùng MoniQ</p>
        </div>
        <section className="signin-card-form signup-card-form" aria-label="Đăng ký MoniQ">
          <SignupForm />
        </section>
      </div>
    </main>
  )
}

export default SignupPage
