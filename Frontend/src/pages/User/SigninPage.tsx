import { SigninForm } from "@/components/auth/signin-form"
import "@/styles/auth/signin-page.css"


const SigninPage = () => {
  return (
    <main className="signin-page app-page-surface">
      <div className="signin-card">
        <div className="signin-card-visual" aria-hidden="true">
          <img src="/placeholder.png" alt="" />
          <p>Quản lý tài chính theo cách của bạn</p>
        </div>
        <section className="signin-card-form" aria-label="Đăng nhập MoniQ">
          <SigninForm />
        </section>
      </div>
    </main>
  )
}

export default SigninPage
