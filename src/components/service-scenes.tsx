'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function ServiceScenes({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.service-scene').forEach((scene) => gsap.fromTo(scene.querySelector('.scene-content'), { opacity: 0.35, y: 18 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out', scrollTrigger: { trigger: scene, start: 'top 78%', end: 'top 35%', toggleActions: 'play none none reverse' } }));
    }, root);
    return () => context.revert();
  }, []);
  return <main ref={root} className="service-scenes">{children}</main>;
}
