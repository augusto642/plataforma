'use client';

import React, { useId } from 'react';
import Link from 'next/link';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  showText?: boolean;
  subtitle?: string;
  href?: string;
  className?: string;
  theme?: 'light' | 'dark';
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  subtitle,
  href = '/',
  className = '',
  theme = 'dark',
}) => {
  const slashGradId = useId();
  const dimensions = {
    sm: { box: 'w-7 h-7 min-w-[28px] rounded-lg', svg: 'w-4 h-4', inner: 'rounded-[6px]', text: 'text-sm', gap: 'gap-2.5' },
    md: { box: 'w-9 h-9 min-w-[36px] rounded-xl', svg: 'w-5 h-5', inner: 'rounded-[10px]', text: 'text-lg', gap: 'gap-3' },
    lg: { box: 'w-10 h-10 min-w-[40px] rounded-xl', svg: 'w-6 h-6', inner: 'rounded-[10px]', text: 'text-xl', gap: 'gap-3.5' },
    xl: { box: 'w-12 h-12 min-w-[48px] rounded-xl', svg: 'w-7 h-7', inner: 'rounded-[10px]', text: 'text-2xl', gap: 'gap-4' },
    '2xl': { box: 'w-14 h-14 min-w-[56px] rounded-2xl', svg: 'w-8 h-8', inner: 'rounded-[14px]', text: 'text-2xl', gap: 'gap-4' },
  }[size];

  const content = (
    <div className={`flex items-center ${dimensions.gap} group cursor-pointer select-none ${className}`}>
      {/* Official Nexus Code Mark (N><) — Identidade Canônica Oficial */}
      <div
        className={`relative ${dimensions.box} bg-gradient-to-br from-[#8257E5] via-[#00E5FF] to-[#04D361] p-[1.5px] shadow-[0_0_18px_rgba(130,87,229,0.38)] shrink-0 flex items-center justify-center group-hover:scale-105 group-hover:shadow-[0_0_24px_rgba(4,211,97,0.35)] transition-all duration-200`}
      >
        <div
          className={`w-full h-full ${
            theme === 'light' ? 'bg-[#0F172A]' : 'bg-[#121217]'
          } ${dimensions.inner} flex items-center justify-center`}
        >
          <svg className={dimensions.svg} viewBox="0 0 100 80" fill="none" aria-hidden="true">
            {/* Letra N em Branco Puro */}
            <path
              d="M18 60L18 20L28 20L48 46L48 20L56 20L56 60L48 60L28 34L28 60Z"
              fill="#FFFFFF"
            />
            {/* Chevron > em Verde Neon Oficial #04D361 */}
            <path
              d="M62 26L74 40L62 54"
              stroke="#04D361"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Chevron < em Rocket Purple #8257E5 */}
            <path
              d="M90 26L78 40L90 54"
              stroke="#8257E5"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Brand Wordmark Oficial: NEXUS em Verde Neon #04D361, CODE em Rocket Purple #996DFF */}
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`font-headline font-black ${dimensions.text} tracking-tight flex items-center`}>
            <span className="text-[#04D361] drop-shadow-[0_0_12px_rgba(4,211,97,0.35)]">NEXUS</span>
            <span className="ml-1 text-[#996DFF] drop-shadow-[0_0_12px_rgba(153,109,255,0.35)]">CODE</span>
          </span>
          {subtitle && (
            <span className="hidden sm:block font-code text-[10px] text-[#00E5FF] tracking-wider uppercase font-bold mt-0.5">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex items-center no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] rounded-xl"
      >
        {content}
      </Link>
    );
  }

  return content;
};

export default Logo;
