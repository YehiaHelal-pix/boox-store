import { redirect } from 'next/navigation';
import { AccountPhoneForm } from '@/components/account-phone-form';
import { AccountSignOutButton } from '@/components/account-sign-out-button';
import { StorePageShell } from '@/components/store-page-shell';
import { getAuthSession } from '@/lib/auth/server';
import { getCustomerProfile } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const session = await getAuthSession();
  const email = session?.user?.email;
  if (typeof email !== 'string' || !email.trim()) redirect('/auth/sign-in');

  const profile = await getCustomerProfile(email);
  return <StorePageShell>
    <main className="page-container narrow-page">
      <p className="section-kicker">BOOX STORE</p>
      <h1>حسابي</h1>
      <p>البريد الإلكتروني</p>
      <p dir="ltr" className="account-email">{email}</p>
      <h2 className="account-section-title">رقم الهاتف</h2>
      <AccountPhoneForm initialPhone={profile?.phone ?? null} />
      <AccountSignOutButton />
    </main>
  </StorePageShell>;
}
