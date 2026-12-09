import { LoginForm } from '@/components/LoginForm';
export const dynamic = 'force-dynamic';
export default function LoginPage() {
  return (
    <main>
      <section style={{ maxWidth: 460, margin: '10vh auto' }}>
        <h1>إدارة بوكس ستور</h1>
        <p className="muted">سجّل الدخول للمتابعة</p>
        <LoginForm />
      </section>
    </main>
  );
}
