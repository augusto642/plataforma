'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MaterialIcon } from '../../../../components/MaterialIcon';

interface TcgHoloCardWidgetProps {
  cardName?: string;
  rarity?: 'MYTHIC LEGEND' | 'SECRET RARE' | 'HOLO RARE' | 'ULTRA RARE';
  element?: string;
  levelRequired?: number;
  logicPower?: number;
  architecturePower?: number;
  cleanCodePower?: number;
  hp?: number;
  avatarImage?: string;
}

export function TcgHoloCardWidget({
  cardName = 'SCRIPTY // ARQUIMAGO',
  rarity = 'HOLO RARE',
  element = 'ASYNC / EVENT LOOP',
  levelRequired = 14,
  logicPower = 96,
  architecturePower = 92,
  cleanCodePower = 94,
  hp = 420,
  avatarImage = '/landing/companions/js-lightning.webp',
}: TcgHoloCardWidgetProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotX = ((y - centerY) / centerY) * -12;
    const rotY = ((x - centerX) / centerX) * 12;

    setRotateX(rotX);
    setRotateY(rotY);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotateX(0);
    setRotateY(0);
  };

  return (
    <div className="rounded-2xl border border-border-subtle bg-dark-surface-container p-5 lg:p-6 shadow-xl space-y-4">
      {/* Header do Widget */}
      <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
        <div className="flex items-center gap-2">
          <MaterialIcon name="style" className="text-secondary text-lg" />
          <h3 className="font-headline font-bold text-sm text-white">Carta TCG Colecionável</h3>
        </div>
        <span className="text-[10px] font-code text-secondary bg-secondary/10 px-2 py-0.5 rounded border border-secondary/30 font-bold">
          NEXUSDEX #002
        </span>
      </div>

      {/* Cartão Holográfico TCG com Efeito 3D Tilt */}
      <div className="perspective-1000 flex justify-center py-1">
        <div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={handleMouseLeave}
          style={{
            transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
            transition: isHovered ? 'transform 0.08s ease-out' : 'transform 0.5s ease-out',
          }}
          className="relative w-64 rounded-2xl p-4 bg-gradient-to-br from-[#12131D] via-[#181926] to-[#0D0E15] border-2 border-primary/60 shadow-[0_15px_35px_rgba(0,0,0,0.7)] cursor-pointer select-none overflow-hidden group hover:border-secondary transition-colors"
        >
          {/* Brilho Holográfico Prismatico Dinâmico Oficial */}
          <div
            className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-45 transition-opacity duration-300 bg-gradient-to-tr from-transparent via-tertiary/30 to-secondary/30 mix-blend-overlay"
            style={{
              transform: `translate(${rotateY * 3}px, ${rotateX * 3}px)`,
            }}
          />

          {/* Topo do Card: Elemento e Raridade */}
          <div className="flex items-center justify-between text-[10px] font-code mb-2.5">
            <span className="px-2 py-0.5 rounded bg-black/70 text-tertiary font-bold border border-tertiary/30">
              ⚡ {element}
            </span>
            <span className="px-2 py-0.5 rounded bg-brand-amber/15 text-brand-amber border border-brand-amber/40 font-extrabold uppercase tracking-wider">
              {rarity}
            </span>
          </div>

          {/* Ilustração / Arte Oficial do Companion */}
          <div className="relative h-32 w-full rounded-xl bg-gradient-to-b from-[#181926] to-[#0D0E15] border border-border-subtle flex items-center justify-center overflow-hidden mb-3 group-hover:border-primary/50 transition-colors">
            <div className="relative w-24 h-24 drop-shadow-[0_0_15px_rgba(130,87,229,0.5)]">
              <Image
                src={avatarImage}
                alt={cardName}
                fill
                className="object-contain transform group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <span className="absolute bottom-1 right-2 text-[10px] font-code font-bold text-secondary">
              HP {hp}
            </span>
          </div>

          {/* Nome e Descrição da Habilidade */}
          <div className="space-y-1 mb-3">
            <h4 className="font-headline font-black text-xs text-white tracking-wide">
              {cardName}
            </h4>
            <p className="text-[10px] font-code text-dark-on-surface-variant leading-relaxed">
              Habilidade Passiva: Multiplica em +20% o XP em desafios de Concorrência assíncrona.
            </p>
          </div>

          {/* Estatísticas de Poder Técnico */}
          <div className="pt-2 border-t border-border-subtle grid grid-cols-3 gap-1 text-center font-code">
            <div className="p-1.5 rounded bg-black/60 border border-white/[0.04]">
              <div className="text-[9px] text-dark-on-surface-variant font-bold">LÓGICA</div>
              <div className="text-xs font-bold text-secondary">{logicPower}</div>
            </div>
            <div className="p-1.5 rounded bg-black/60 border border-white/[0.04]">
              <div className="text-[9px] text-dark-on-surface-variant font-bold">ARQUIT.</div>
              <div className="text-xs font-bold text-tertiary">{architecturePower}</div>
            </div>
            <div className="p-1.5 rounded bg-black/60 border border-white/[0.04]">
              <div className="text-[9px] text-dark-on-surface-variant font-bold">CLEAN</div>
              <div className="text-xs font-bold text-brand-amber">{cleanCodePower}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Rodapé com link para o Álbum NexusDex */}
      <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs font-code">
        <span className="text-dark-on-surface-variant text-[11px]">18 de 50 cartas desbloqueadas</span>
        <Link href="/profile" className="text-secondary hover:underline flex items-center gap-1 font-semibold">
          <span>Abrir NexusDex</span>
          <MaterialIcon name="arrow_forward" className="text-xs" />
        </Link>
      </div>
    </div>
  );
}