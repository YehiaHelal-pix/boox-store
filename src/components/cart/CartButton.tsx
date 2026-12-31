'use client'
import Image from 'next/image'
import { useCart } from '@/store/cart'
import { useEffect, useState } from 'react'

export default function CartButton({ onClick }: { onClick: () => void }) {
    const count = useCart(s => s.count())
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    return (
        <button
            onClick={onClick}
            className="navbar-neon-icon navbar-icon-btn cart-btn"
            aria-label="Open Cart"
        >
            <Image src="/assets/navigation/cart.png" width={28} height={28} alt="" className="boox-nav-art" />
            {mounted && count > 0 && (
                <span className="absolute -top-1 -right-1 bg-[var(--neon)] text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full pointer-events-none shadow-[0_0_10px_rgba(99,102,241,0.8)]">
                    {count}
                </span>
            )}
        </button>
    )
}
