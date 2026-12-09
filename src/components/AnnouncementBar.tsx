'use client'
import { useEffect, useState } from 'react'

export default function AnnouncementBar() {
  const [data, setData] = useState<{is_visible:boolean,text:string,bg_color:string,text_color:string}|null>(null)

  useEffect(() => {
    fetch('/api/announcement').then(r=>r.json()).then(setData).catch(()=>setData(null))
  }, [])

  if (!data?.is_visible || !data?.text) return null

  return (
    <div style={{
      width: '100%',
      overflow: 'hidden',
      padding: '8px 0',
      backgroundColor: 'var(--boox-counter, #121216)',
      borderBottom: '1px solid rgba(245,245,247,0.1)',
      zIndex: 99,
      position: 'relative'
    }}>
      <div style={{
        display: 'inline-block',
        whiteSpace: 'nowrap',
        animation: 'marquee-rtl 25s linear infinite',
        fontSize: '14px',
        fontWeight: '600',
        color: 'var(--boox-titanium, #f5f5f7)',
        paddingRight: '100%'
      }}>
        {data.text} &nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp; {data.text} &nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp; {data.text}
      </div>
    </div>
  )
}
