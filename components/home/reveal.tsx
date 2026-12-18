"use client";

import { useEffect, useRef } from "react";

interface RevealProps {
  className?: string;
  ariaHidden?: boolean;
  children: React.ReactNode;
}

// Sección que aparece al entrar en pantalla: añade la clase `in` una sola vez.
export default function Reveal({ className = "", ariaHidden, children }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.classList.contains("in")) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className={"reveal " + className}
      aria-hidden={ariaHidden ? true : undefined}
    >
      {children}
    </section>
  );
}
