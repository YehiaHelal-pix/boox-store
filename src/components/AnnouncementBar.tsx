'use client'
import { useEffect, useState } from 'react'

interface Announcement {
  is_visible: boolean
  text: string
  bg_color: string
  text_color: string
}

export default function AnnouncementBar() {
  const [data, setData] = useState<Announcement | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/announcement', { signal: controller.signal })
      .then(async (response) => response.ok ? response.json() as Promise<Announcement> : null)
      .then(setData)
      .catch(() => undefined)
    return () => controller.abort()
  }, [])

  if (!data?.is_visible || !data.text) return null

  return (
    <div
      className="boox-announcement-bar"
      role="status"
      style={{ backgroundColor: data.bg_color, color: data.text_color }}
    >
      {data.text}
    </div>
  )
}
