import React from 'react'
import { RegisterForm } from './RegisterForm'
import AuthShell from '@/components/admin/AuthShell'

export const metadata = {
  title: 'إنشاء حساب المالك - Boox Store',
  description: 'إنشاء حساب مالك Boox Store وتهيئة لوحة الإدارة.',
  robots: { index: false, follow: false },
}

export default function RegisterPage() {
  return (
    <AuthShell
      wide
      title="إنشاء حساب المالك"
      subtitle="خطوة واحدة لتهيئة لوحة إدارة Boox Store. بعد الإنشاء يُقفل التسجيل ولا يدخل اللوحة إلا المالك."
    >
      <RegisterForm />
    </AuthShell>
  )
}
