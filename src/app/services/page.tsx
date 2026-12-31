'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { uploadFiles } from '@/lib/client-uploads'
import { Wrench, RefreshCcw, Package, Phone, UserRound, Smartphone, MapPin, ImagePlus, Camera, FileText, HardDrive } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

gsap.registerPlugin(ScrollTrigger)

const ALL_MODELS = [
  'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16', 'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15', 'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14', 'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini', 'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 mini', 'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11', 'iPhone XS Max', 'iPhone XS', 'iPhone XR', 'iPhone X', 'iPhone 8 Plus', 'iPhone 8', 'iPhone SE (3rd gen)', 'iPhone SE (2nd gen)',
  'iPad Pro 13" M4', 'iPad Pro 11" M4', 'iPad Pro 13" M2', 'iPad Pro 11" M2', 'iPad Air M2 13"', 'iPad Air M2 11"', 'iPad Air (5th gen)', 'iPad (10th gen)', 'iPad (9th gen)', 'iPad mini (6th gen)',
  'MacBook Pro 16" M4 Pro', 'MacBook Pro 16" M4', 'MacBook Pro 14" M4 Pro', 'MacBook Pro 14" M4', 'MacBook Pro 16" M3 Max', 'MacBook Pro 14" M3', 'MacBook Air 15" M3', 'MacBook Air 13" M3', 'MacBook Air 15" M2', 'MacBook Air 13" M2', 'MacBook Air 13" M1',
  'AirPods Pro (2nd gen)', 'AirPods (4th gen)', 'AirPods Max', 'Apple Watch Ultra 2', 'Apple Watch Series 10', 'Apple Watch SE'
]

const STORAGE_OPTIONS = ['64GB', '128GB', '256GB', '512GB', '1TB', '2TB']
const CONDITION_OPTIONS = ['كالجديد تماماً (بدون خدوش)', 'ممتاز (خدوش بسيطة جداً)', 'جيد (خدوش واضحة)', 'مقبول (يحتاج صيانة خفيفة)']

type ServiceType = 'trade' | 'maintenance' | 'shipping'
type Product = { id: string, name: string, price: number, image_url: string }

function pushToast(msg: string, type: 'success' | 'error' | 'warn') {
  window.dispatchEvent(new CustomEvent('boox-toast', { detail: { msg, type } }))
}

async function compressImg(file: File): Promise<Blob> {
  try {
    if (typeof window === 'undefined' || !window.createImageBitmap) return file
    const bmp = await createImageBitmap(file)
    const cv = document.createElement('canvas')
    let w = bmp.width, h = bmp.height, mx = 900
    if (w > h) { if (w > mx) { h = h * mx / w; w = mx; } } 
    else { if (h > mx) { w = w * mx / h; h = mx; } }
    cv.width = Math.round(w); cv.height = Math.round(h)
    cv.getContext('2d')?.drawImage(bmp, 0, 0, cv.width, cv.height)
    return await new Promise<Blob>((resolve, reject) => {
      cv.toBlob((blob) => {
        if (!blob) reject(new Error('Compression failed'))
        else resolve(blob)
      }, 'image/jpeg', 0.78)
    })
  } catch {
    return file
  }
}

async function uploadImg(file: File, subdir: string) {
  try {
    const blob = await compressImg(file)
    const urls = await uploadFiles([new File([blob], file.name, { type: 'image/jpeg' })], subdir)
    return urls[0] ?? null
  } catch {
    return null
  }
}

export default function ServicesPage() {
  const en = useSiteLanguage() === 'en'
  const notify = (ar: string, english: string, type: 'error' | 'warn') => pushToast(en ? english : ar, type)
  const [activeTab, setActiveTab] = useState<ServiceType>('trade')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [storeProducts, setStoreProducts] = useState<Product[]>([])
  const [whatsappNumber, setWhatsappNumber] = useState('')

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [deviceModel, setDeviceModel] = useState('')
  const [description, setDescription] = useState('')
  const [shippingAddress, setShippingAddress] = useState('')
  const [mediaFiles, setMediaFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [showProgress, setShowProgress] = useState(false)
  const [progressWidth, setProgressWidth] = useState('0%')

  useEffect(() => {
    const media = gsap.matchMedia()
    const scenes = gsap.utils.toArray<HTMLElement>('.service-scene')

    media.add('(min-width: 681px) and (prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        gsap.set(scenes, { autoAlpha: 0, y: 28, scale: 0.96, rotateX: 2 })
        gsap.set(scenes[0], { autoAlpha: 1, y: 0, scale: 1, rotateX: 0 })
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: '#service-scenes',
            start: 'top top+=12%',
            end: '+=1550',
            scrub: 0.65,
            pin: true,
            anticipatePin: 1,
          },
        })
        for (let index = 0; index < scenes.length - 1; index += 1) {
          timeline.to(scenes[index], { autoAlpha: 0, y: -24, scale: 0.98, rotateX: -1, duration: 0.4 })
          timeline.fromTo(scenes[index + 1], { autoAlpha: 0, y: 28, scale: 0.96, rotateX: 2 }, { autoAlpha: 1, y: 0, scale: 1, rotateX: 0, duration: 0.4 })
        }
      })
      return () => context.revert()
    })

    media.add('(max-width: 680px) and (prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        scenes.forEach((scene) => {
          gsap.fromTo(scene, { autoAlpha: 0, y: 18 }, {
            autoAlpha: 1,
            y: 0,
            duration: 0.55,
            ease: 'power2.out',
            scrollTrigger: { trigger: scene, start: 'top 88%', once: true },
          })
        })
      })
      return () => context.revert()
    })

    media.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set(scenes, { clearProps: 'all' })
    })
    return () => media.revert()
  }, [])

  const [storageSize, setStorageSize] = useState('')
  const [condition, setCondition] = useState('')
  const [targetProductMode, setTargetProductMode] = useState<'store'|'custom'>('store')
  const [selectedStoreProductId, setSelectedStoreProductId] = useState('')
  const [customDesiredModel, setCustomDesiredModel] = useState('')

  useEffect(() => {
    fetch('/api/settings')
      .then(response => response.json())
      .then((settings: { whatsapp_number?: unknown }) => {
        if (typeof settings.whatsapp_number === 'string') setWhatsappNumber(settings.whatsapp_number.replace(/\D/g, ''))
      })
      .catch(() => undefined)
    fetch('/api/products')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setStoreProducts(data.filter(p => p.is_visible && p.in_stock))
      })
      .catch(() => {})
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return
    const files = Array.from(e.target.files)
    setMediaFiles(prev => [...prev, ...files])
    const urls = files.map(f => URL.createObjectURL(f))
    setPreviews(prev => [...prev, ...urls])
  }

  const removeFile = (index: number) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index))
    setPreviews(prev => prev.filter((_, i) => i !== index))
  }

  const resetForm = () => {
    setName(''); setPhone(''); setDeviceModel(''); setDescription(''); setShippingAddress('')
    setStorageSize(''); setCondition(''); setTargetProductMode('store'); setSelectedStoreProductId(''); setCustomDesiredModel('')
    setMediaFiles([]); setPreviews([]); setSuccessMsg('')
  }

  const submitMaintenance = async () => {
    if (!name || !phone || !deviceModel || !description) {
      notify('يرجى تعبئة الحقول المطلوبة', 'Please complete the required fields', 'warn'); return
    }
    setIsSubmitting(true)
    setShowProgress(true)
    setProgressWidth('30%')
    try {
      const mediaUrls: string[] = []
      for (const file of mediaFiles) {
        const u = await uploadImg(file, 'maintenance')
        if (u) mediaUrls.push(u)
      }
      setProgressWidth('70%')
      const response = await fetch('/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name, customer_phone: phone, device_model: deviceModel, issue_description: description, notes: '', media_urls: mediaUrls,
        }),
      })
      if (!response.ok) throw new Error(en ? 'Could not submit the repair request' : 'فشل إرسال طلب الصيانة')
      setProgressWidth('100%')
      setSuccessMsg(en ? 'Request submitted. The store will contact you.' : 'تم إرسال طلبك بنجاح! سنتواصل معك قريباً.')
    } catch {
      notify('حدث خطأ أثناء الإرسال', 'Could not submit the request', 'error')
    }
    setIsSubmitting(false)
    setTimeout(() => { setShowProgress(false); setProgressWidth('0%') }, 800)
  }

  const submitTrade = async () => {
    if (!name || !phone || !deviceModel || !condition || !storageSize) {
      notify('يرجى تعبئة الحقول المطلوبة', 'Please complete the required fields', 'warn'); return
    }
    let desiredDevice = ''
    if (targetProductMode === 'store') {
      const sp = storeProducts.find(p => p.id === selectedStoreProductId)
      if (!sp) { notify('اختر المنتج المطلوب الترقية إليه', 'Choose the device you want', 'warn'); return }
      desiredDevice = `[من المتجر] ${sp.name} - ${sp.price} ج`
    } else {
      if (!customDesiredModel) { notify('يرجى كتابة الجهاز المطلوب', 'Enter the device you want', 'warn'); return }
      desiredDevice = customDesiredModel
    }

    setIsSubmitting(true)
    setShowProgress(true)
    setProgressWidth('30%')
    try {
      const mediaUrls: string[] = []
      for (const file of mediaFiles) {
        const u = await uploadImg(file, 'trade')
        if (u) mediaUrls.push(u)
      }
      setProgressWidth('70%')
      const response = await fetch('/api/trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name, customer_phone: phone, device_model: `${deviceModel} - ${storageSize}`, device_condition: condition, desired_model: desiredDevice, notes: '', media_urls: mediaUrls,
        }),
      })
      if (!response.ok) throw new Error(en ? 'Could not submit the trade-in request' : 'فشل إرسال طلب الاستبدال')
      setProgressWidth('100%')
      setSuccessMsg(en ? 'Trade-in request submitted. The store will contact you.' : 'تم إرسال طلب الاستبدال! سنقيّم جهازك ونتواصل معك.')
    } catch {
      notify('حدث خطأ أثناء الإرسال', 'Could not submit the request', 'error')
    }
    setIsSubmitting(false)
    setTimeout(() => { setShowProgress(false); setProgressWidth('0%') }, 800)
  }

  const submitShipping = async () => {
    if (!name || !phone || !description || !shippingAddress) {
      notify('يرجى تعبئة الحقول المطلوبة', 'Please complete the required fields', 'warn'); return
    }
    setIsSubmitting(true)
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name,
          customer_phone: phone,
          customer_address: shippingAddress,
          notes: `[طلب منتج خاص من صفحة الخدمات]: ${description}`
        })
      })
      if (!response.ok) throw new Error(en ? 'Could not register the order' : 'تعذّر تسجيل الطلب')
      
      const lines = [
        'السلام عليكم Boox Store', 'طلب منتج خاص جديد:', '',
        ` الاسم: ${name}`, ` رقم الهاتف: ${phone}`, ` اللوكيشن/العنوان: ${shippingAddress}`,
        ` المنتج المطلوب: ${description}`
      ]
      if (whatsappNumber) window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer')
      setSuccessMsg(whatsappNumber ? (en ? 'Order registered. WhatsApp is open so you can send the request.' : 'تم تسجيل طلبك وفتح واتساب لإرساله.') : (en ? 'Order registered successfully.' : 'تم تسجيل طلبك بنجاح.'))
    } catch {
      notify('حدث خطأ أثناء الإرسال', 'Could not submit the request', 'error')
    }
    setIsSubmitting(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (activeTab === 'maintenance') submitMaintenance()
    else if (activeTab === 'trade') submitTrade()
    else submitShipping()
  }

  return (
    <div id="home" className="boox-services-page min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans pb-20 relative overflow-hidden" dir={en ? 'ltr' : 'rtl'}>
      
      <div className="absolute inset-0 pointer-events-none z-0">
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(99, 102, 241, .12), transparent)' }}></div>
      </div>

      <div className="relative z-10 w-full max-w-[800px] mx-auto px-4 pt-8">
        
        {/* EXACT Homepage Hero Logo & Title */}
        <div className="text-center mb-8">
          <Image 
            src="/assets/boox-store-logo-neon.png" 
            alt="Boox Store Logo" 
            width={120} height={120} 
            className="hero-logo mx-auto"
            priority
          />
          <h1 className="hero-title mt-4" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)' }}>
            {en ? <>Boox Store <span>Services</span></> : <>خدمات <span>Boox Store</span></>}
          </h1>
          <Link href="/" className="inline-flex items-center gap-1 text-[13px] text-[var(--text-dim)] hover:text-[var(--neon-1)] transition-colors mt-2" style={{ textDecoration: 'none' }}>
            {en ? 'Home' : 'العودة للرئيسية'}
          </Link>
        </div>

        <section id="service-scenes" aria-label={en ? 'Service requests' : 'طلبات الخدمات'} className="relative mb-8">
          {[
            { id: 'repair', title: en ? 'Repair, done right.' : 'صيانة على أصولها.', description: en ? 'Tell us what happened and our team will guide you through the next step.' : 'قولنا إيه اللي حصل لجهازك، وفريقنا هيوجهك للخطوة الجاية بكل وضوح.', label: en ? 'Care for every detail' : 'عناية في كل تفصيلة' },
            { id: 'support', title: en ? 'Real help, close by.' : 'مساعدة قريبة منك.', description: en ? 'Clear answers from people who know your devices and your needs.' : 'إجابة واضحة من ناس فاهمة جهازك واحتياجك، من غير لف ودوران.', label: en ? 'People, not bots' : 'ناس فاهمة جهازك' },
            { id: 'trade', title: en ? 'Ready for an upgrade?' : 'جاهز تغيّر جهازك؟', description: en ? 'Share your device details and get a straightforward trade-in evaluation.' : 'ابعت تفاصيل جهازك وخد تقييم استبدال واضح يساعدك تختار براحتك.', label: en ? 'A smarter next step' : 'خطوة أذكى لجهازك' },
            { id: 'delivery', title: en ? 'Your next device, closer.' : 'جهازك الجاي أقرب.', description: en ? 'Choose what you want and let us help arrange the order.' : 'قولنا نفسك في إيه، وإحنا نساعدك ترتب طلبك بسهولة.', label: en ? 'From store to your door' : 'من المتجر لحد عندك' },
          ].map((scene, index) => (
            <article key={scene.id} className={`service-scene service-scene--${scene.id}`}>
              <div className="service-scene-copy">
                <span className="service-scene-kicker">{en ? 'BOOX STORE / SERVICES' : 'بوكس ستور / خدماتك'} <b>{String(index + 1).padStart(2, '0')} / 04</b></span>
                <h2>{scene.title}</h2>
                <p>{scene.description}</p>
                <Link href="#service-request" className="service-scene-link">
                  {en ? 'Start your request' : 'ابدأ طلبك'}
                  <span aria-hidden="true">{en ? '↗' : '↖'}</span>
                </Link>
              </div>
              <div className="service-scene-art" aria-hidden="true">
                <span className="service-scene-orbit service-scene-orbit--one" />
                <span className="service-scene-orbit service-scene-orbit--two" />
                <div className="service-scene-product">
                  <Image src="/images/iphone-official/iphone-18-pro-max-burgundy-finish.png" alt="" fill sizes="(max-width: 680px) 52vw, 25vw" className="service-scene-product-image" />
                </div>
                <span className="service-scene-badge">{scene.label}</span>
                <span className="service-scene-index">{String(index + 1).padStart(2, '0')}</span>
              </div>
            </article>
          ))}
        </section>

        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '30px' }}>
          {[
            { id: 'trade', icon: RefreshCcw, label: en ? 'Trade in' : 'استبدال الجهاز' },
            { id: 'maintenance', icon: Wrench, label: en ? 'Repair request' : 'طلب صيانة' },
            { id: 'shipping', icon: Package, label: en ? 'Special order' : 'طلب منتج خاص' }
          ].map(tab => (
            <button
              key={tab.id}
              className="boox-service-tab"
              aria-pressed={activeTab === tab.id}
              onClick={() => { setActiveTab(tab.id as ServiceType); resetForm() }}
              style={{
                background: activeTab === tab.id ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                border: `1px solid ${activeTab === tab.id ? 'var(--neon-1)' : 'var(--glass-border)'}`,
                color: activeTab === tab.id ? 'var(--neon-1)' : 'var(--text-dim)',
                padding: '10px 20px',
                borderRadius: '24px',
                fontSize: '0.9rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: activeTab === tab.id ? '0 0 16px rgba(99, 102, 241, 0.2)' : 'none'
              }}
            >
              {tab.id === 'maintenance' ? <tab.icon size={19} aria-hidden="true" /> :
                <Image src={'/assets/services/' + (tab.id === 'trade' ? 'trade' : 'package') + '.png'} alt="" width={28} height={28} className="boox-service-image" />}
              {tab.label}
            </button>
          ))}
        </div>

        {/* The Exact Form Card from the Homepage */}
        <div id="service-request" className="form-card" style={{ margin: '0 auto', opacity: 1, maxHeight: '2000px', transform: 'none' }}>
          {!successMsg ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              <div className="form-row">
                <div className="field-wrap">
                  <label className="field-label"><UserRound size={16} aria-hidden="true" />{en ? 'Name' : 'الاسم'}</label>
                  <input type="text" className="fi" placeholder={en ? 'Your name' : 'اسمك الكريم'} value={name} onChange={e => setName(e.target.value)} required />
                </div>
                <div className="field-wrap">
                  <label className="field-label"><Image src="/assets/services/phone.png" alt="" width={24} height={24} className="boox-service-image" />{en ? 'Phone number' : 'رقم الهاتف'}</label>
                  <input type="tel" className="fi" placeholder="+20 xxx xxxx xxx" value={phone} onChange={e => setPhone(e.target.value)} required />
                </div>
              </div>

              {(activeTab === 'trade' || activeTab === 'maintenance') && (
                <>
                  <div className="field-wrap">
                    <label className="field-label"><Smartphone size={16} aria-hidden="true" />{en ? 'Your current device' : 'جهازك الحالي'}</label>
                    <select className="fi" value={deviceModel} onChange={e => setDeviceModel(e.target.value)} required>
                      <option value="" disabled>{en ? 'Choose your current device' : 'اختر جهازك الحالي'}</option>
                      {ALL_MODELS.map(m => <option key={m} value={m}>{m}</option>)}
                      <option value="other">{en ? 'Other' : 'أخرى'}</option>
                    </select>
                  </div>

                  {activeTab === 'trade' && (
                    <div className="form-row">
                      <div className="field-wrap">
                        <label className="field-label"><HardDrive size={16} aria-hidden="true" />{en ? 'Current storage' : 'التخزين الحالي'}</label>
                        <select className="fi" value={storageSize} onChange={e => setStorageSize(e.target.value)} required>
                          <option value="" disabled>{en ? 'Select storage' : 'التخزين'}</option>
                          {STORAGE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                      <div className="field-wrap">
                        <label className="field-label"><Wrench size={16} aria-hidden="true" />{en ? 'Device condition' : 'حالة الجهاز'}</label>
                        <select className="fi" value={condition} onChange={e => setCondition(e.target.value)} required>
                          <option value="" disabled>{en ? 'Select condition' : 'الحالة'}</option>
                          <option>{en ? 'Excellent' : 'ممتاز'}</option>
                          <option>{en ? 'Very good' : 'جيد جداً'}</option>
                          <option>{en ? 'Good' : 'جيد'}</option>
                          <option>{en ? 'Fair' : 'مقبول'}</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {activeTab === 'maintenance' && (
                    <div className="field-wrap">
                      <label className="field-label"><FileText size={16} aria-hidden="true" />{en ? 'Describe the issue' : 'وصف المشكلة'}</label>
                      <textarea className="fi" placeholder={en ? 'Describe the issue in detail...' : 'اوصف المشكلة بالتفصيل...'} value={description} onChange={e => setDescription(e.target.value)} required></textarea>
                    </div>
                  )}
                </>
              )}

              {activeTab === 'trade' && (
                <div className="field-wrap">
                  <label className="field-label"><Smartphone size={16} aria-hidden="true" />{en ? 'Requested device' : 'الجهاز المطلوب'}</label>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                    <button type="button" className="upload-btn" onClick={() => setTargetProductMode('store')} style={{ margin: 0 }}>{en ? 'From the store' : 'من المتجر'}</button>
                    <button type="button" className="upload-btn" onClick={() => setTargetProductMode('custom')} style={{ margin: 0 }}>{en ? 'Enter manually' : 'كتابة يدوي'}</button>
                  </div>

                  {targetProductMode === 'store' ? (
                    <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px', background: 'rgba(0,0,0,0.2)', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
                      {storeProducts.length === 0 ? (
                        <p style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: '13px' }}>{en ? 'Loading...' : 'جاري التحميل...'}</p>
                      ) : (
                        storeProducts.map(prod => (
                          <label key={prod.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', borderRadius: '8px', cursor: 'pointer', border: `1px solid ${selectedStoreProductId === prod.id ? 'var(--neon-1)' : 'var(--glass-border)'}`, background: selectedStoreProductId === prod.id ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.02)' }}>
                            <input type="radio" style={{ display: 'none' }} checked={selectedStoreProductId === prod.id} onChange={() => setSelectedStoreProductId(prod.id)} />
                            {prod.image_url ? <img src={prod.image_url} style={{ width: '40px', height: '40px', objectFit: 'contain' }} alt="" /> : <div style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px' }}></div>}
                            <div>
                              <div style={{ fontSize: '14px', fontWeight: 'bold' }}>{prod.name}</div>
                              <div style={{ fontSize: '12px', color: 'var(--neon-1)', marginTop: '4px' }}>{prod.price.toLocaleString(en ? 'en-US' : 'ar-EG')} {en ? 'EGP' : 'ج'}</div>
                            </div>
                          </label>
                        ))
                      )}
                    </div>
                  ) : (
                    <textarea className="fi" placeholder={en ? 'Enter the model and storage you want...' : 'اكتب الموديل والمساحة المطلوبة...'} value={customDesiredModel} onChange={e => setCustomDesiredModel(e.target.value)} required></textarea>
                  )}
                </div>
              )}

              {activeTab === 'shipping' && (
                <>
                  <div className="field-wrap">
                    <label className="field-label"><Package size={16} aria-hidden="true" />{en ? 'Requested product' : 'المنتج المطلوب'}</label>
                    <textarea className="fi" placeholder={en ? 'Describe the product...' : 'المنتج بالتفصيل...'} value={description} onChange={e => setDescription(e.target.value)} required></textarea>
                  </div>
                  <div className="field-wrap">
                    <label className="field-label"><Image src="/assets/services/maps.png" alt="" width={24} height={24} className="boox-service-image" />{en ? 'Delivery address' : 'عنوان الشحن'}</label>
                    <input type="text" className="fi" placeholder={en ? 'City - area - street' : 'المحافظة - المنطقة - الشارع'} value={shippingAddress} onChange={e => setShippingAddress(e.target.value)} required />
                  </div>
                </>
              )}

              {(activeTab === 'trade' || activeTab === 'maintenance') && (
                <div className="field-wrap">
                  <label className="field-label"><Image src="/assets/services/gallery.png" alt="" width={24} height={24} className="boox-service-image" />{en ? 'Device or issue photos (optional)' : 'صور الجهاز أو المشكلة (اختياري)'}</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '8px' }}>
                    <label className="upload-btn" style={{ margin: 0 }}>
                      <Image src="/assets/services/gallery.png" alt="" width={28} height={28} className="boox-service-image" />{en ? 'Photo library' : 'المعرض'}
                      <input type="file" multiple accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />
                    </label>
                    <label className="upload-btn" style={{ margin: 0, background: 'rgba(255,255,255,0.08)' }}>
                      <Image src="/assets/services/camera.png" alt="" width={28} height={28} className="boox-service-image" />{en ? 'Camera' : 'الكاميرا'}
                      <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handleFileChange} />
                    </label>
                  </div>
                  
                  <div className="upload-preview">
                    {previews.map((url, i) => (
                      <div key={url} style={{ position: 'relative', display: 'inline-block', marginRight: '8px' }}>
                        <img src={url} className="upload-thumb" alt={en ? 'Preview' : 'معاينة'} />
                        <button type="button" onClick={() => removeFile(i)} aria-label={en ? 'Remove photo' : 'حذف الصورة'} style={{ position: 'absolute', top: '2px', right: '2px', background: 'var(--bg-card)', color: 'var(--text)', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--glass-border)', cursor: 'pointer' }}>×</button>
                      </div>
                    ))}
                  </div>
                  
                  <div className="progress-bar-wrap" style={{ display: showProgress ? 'block' : 'none' }}>
                    <div className="progress-bar-fill" style={{ width: progressWidth }}></div>
                  </div>
                </div>
              )}

              <button type="button" className="btn-submit" disabled={isSubmitting} onClick={handleSubmit} style={{ marginTop: '10px' }}>
                {isSubmitting ? (en ? 'Submitting...' : 'يتم الإرسال...') : (
                  <>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                    </svg>
                    {activeTab === 'trade' ? (en ? 'Submit trade-in request' : 'طلب الاستبدال') : activeTab === 'maintenance' ? (en ? 'Submit repair request' : 'إرسال طلب الصيانة') : (en ? 'Confirm special order' : 'تأكيد طلب الشحن')}
                  </>
                )}
              </button>

            </div>
          ) : (
            <div className="form-success" style={{ display: 'flex' }}>
              <svg viewBox="0 0 24 24" width="72" height="72" fill="none" stroke="#22c55e" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <h3>{en ? 'Your request was submitted.' : 'تم إرسال طلبك بنجاح!'}</h3>
              <p style={{ color: 'var(--text-dim)' }}>{successMsg}</p>
              <button onClick={resetForm} className="btn-submit" style={{ marginTop: '8px' }}>{en ? 'New request' : 'طلب جديد'}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
