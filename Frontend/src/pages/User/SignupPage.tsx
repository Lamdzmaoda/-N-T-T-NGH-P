import { SignupForm } from "@/components/auth/signup-form"
import "@/styles/auth/signin-page.css"

const SignupPage = () => {
  return (
    <main className="signin-page">
      <div className="signin-card signup-card">
        <aside className="signin-card-visual" aria-label="Minh họa đăng ký">
          <img src="/placeholderSignUp.png" alt="" />
          <p>Bắt đầu hành trình quản lý tài chính cùng MoniQ</p>
        </aside>
        <section className="signin-card-form signup-card-form" aria-label="Đăng ký MoniQ">
          <SignupForm />
        </section>
      </div>
      <p className="signin-footer">MoniQ · Đồng hành cùng bạn trong mỗi kế hoạch tài chính</p>
    </main>
  )
}

export default SignupPage
