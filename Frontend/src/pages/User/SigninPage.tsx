import { SigninForm } from "@/components/auth/signin-form"
import "@/styles/auth/signin-page.css"


const SigninPage = () => {
  return (
    <main className="signin-page">
      <div className="signin-card">
        <aside className="signin-card-visual" aria-label="Minh họa đăng nhập">
          <img src="/placeholder.png" alt="" />
          <p>Quản lý tài chính theo cách của bạn</p>
        </aside>
        <section className="signin-card-form" aria-label="Đăng nhập MoniQ">
          <SigninForm />
        </section>
      </div>
      <p className="signin-footer">MoniQ · Đồng hành cùng bạn trong mỗi kế hoạch tài chính</p>
    </main>
  )
}

export default SigninPage
