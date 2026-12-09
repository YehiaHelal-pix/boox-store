'use client'
import { useState, useEffect } from 'react'

export interface CustomerData {
    name: string
    phone: string
    last_seen: string
    viewed_products: string[]
    favorite_ids: string[]
}

const CUSTOMER_KEY = 'boox_customer'

export function useCustomer() {
    const [customer, setCustomer] = useState<CustomerData>({
        name: '',
        phone: '',
        last_seen: new Date().toISOString(),
        viewed_products: [],
        favorite_ids: []
    })

    const [sessionId, setSessionId] = useState<string>('')
    const [isLoaded, setIsLoaded] = useState(false)

    useEffect(() => {
        let sid = localStorage.getItem('boox_session_id')
        if (!sid) {
            sid = crypto.randomUUID()
            localStorage.setItem('boox_session_id', sid)
        }
        setSessionId(sid)

        const stored = localStorage.getItem(CUSTOMER_KEY)
        if (stored) {
            try {
                const parsed = JSON.parse(stored)
                setCustomer(parsed)
                // Set cookies for server access
                if (parsed.name) document.cookie = `boox_customer_name=${encodeURIComponent(parsed.name)}; path=/; max-age=31536000`
                if (parsed.phone) document.cookie = `boox_customer_phone=${encodeURIComponent(parsed.phone)}; path=/; max-age=31536000`
            } catch (e) {
                console.error('Failed to parse stored customer', e)
            }
        }
        setIsLoaded(true)
    }, [])

    const syncToServer = async (sid: string, data: CustomerData) => {
        if (!sid) return
        try {
            const response = await fetch('/api/customer-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_id: sid,
                    name: data.name,
                    phone: data.phone,
                    viewed_products: data.viewed_products,
                    favorite_ids: data.favorite_ids,
                }),
            })
            // The server is authoritative for the session id: adopt the id it
            // issued (bound to the signed cookie) so local state stays in sync.
            const saved: unknown = await response.json().catch(() => null)
            const serverId =
                saved !== null && typeof saved === 'object' && !Array.isArray(saved)
                    ? (saved as Record<string, unknown>).session_id
                    : null
            if (typeof serverId === 'string' && serverId !== '' && serverId !== sid) {
                localStorage.setItem('boox_session_id', serverId)
                setSessionId(serverId)
            }
        } catch (e) {
            // Best-effort sync: the local copy is the source of truth.
            console.error('Failed to sync customer session', e)
        }
    }

    const saveCustomer = (update: Partial<CustomerData>) => {
        setCustomer(prev => {
            const next = { ...prev, ...update, last_seen: new Date().toISOString() }
            localStorage.setItem(CUSTOMER_KEY, JSON.stringify(next))
            if (next.name) document.cookie = `boox_customer_name=${encodeURIComponent(next.name)}; path=/; max-age=31536000`
            if (next.phone) document.cookie = `boox_customer_phone=${encodeURIComponent(next.phone)}; path=/; max-age=31536000`
            if (sessionId) syncToServer(sessionId, next)
            return next
        })
    }

    const clearCustomer = () => {
        const empty: CustomerData = { name: '', phone: '', last_seen: new Date().toISOString(), viewed_products: [], favorite_ids: [] }
        setCustomer(empty)
        localStorage.removeItem(CUSTOMER_KEY)
        document.cookie = 'boox_customer_name=; path=/; max-age=0'
        document.cookie = 'boox_customer_phone=; path=/; max-age=0'
        if (sessionId) syncToServer(sessionId, empty)
    }

    return { customer, saveCustomer, clearCustomer, isLoaded, sessionId }
}
