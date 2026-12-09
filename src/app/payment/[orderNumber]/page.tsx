import { StorePageShell } from '@/components/store-page-shell';
import { PaymentForm } from '@/components/payment-form';
import { queryOne } from '@/lib/db';

interface PaymentSettings { vodafone_cash_number?: string; instapay_address?: string }
interface SettingRow { value: PaymentSettings }

export default async function PaymentPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  if (!/^BX-\d{4}$/.test(orderNumber)) return <StorePageShell><main className="page-container narrow-page"><h1>تعذر العثور على الطلب.</h1></main></StorePageShell>;
  const settings = await queryOne<SettingRow>(`SELECT value FROM public.site_settings WHERE key = $1 LIMIT 1`, ['payment_methods']);
  const vodafone = settings?.value?.vodafone_cash_number?.trim();
  const instapay = settings?.value?.instapay_address?.trim();
  const paymentConfigured = Boolean(vodafone || instapay);
  return <StorePageShell><main className="page-container narrow-page"><p className="section-kicker">{orderNumber}</p><h1>إثبات الدفع</h1>{paymentConfigured ? <><p>حوّل عبر الطريقة التي تناسبك:</p><div className="payment-destinations">{vodafone && <p>Vodafone Cash <strong dir="ltr">{vodafone}</strong></p>}{instapay && <p>InstaPay <strong dir="ltr">{instapay}</strong></p>}</div><p>بعد الإرسال يظل الطلب بانتظار تأكيد المتجر.</p><PaymentForm orderNumber={orderNumber} /></> : <p>لم يضف المتجر بيانات الدفع بعد.</p>}</main></StorePageShell>;
}
