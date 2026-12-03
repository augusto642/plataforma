import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FAQ_ITEMS } from '../../../../components/landing/faq-data';
import { PLAN_PRICES } from '../../../../components/landing/pricing-data';
import { LumiSection } from '../components/LumiSection';
import { PlanosFaqCtaSection } from '../components/PlanosFaqCtaSection';
import { TorreSection } from '../components/TorreSection';
import HeroCtaPrototypePage from '../page';
import {
  DIE_FACE_ANGLES,
  DIE_FACE_PIP_SLOTS,
  SOCRATIC_LEVELS,
  TOWER_SQUARES,
  TOWER_TOTAL_ARC,
  TOWER_TURNS,
} from '../prototype-data';

describe('Lumi socrática, Torre de Desafios e renderização modular do protótipo', () => {
  it('mantém os 3 níveis progressivos da tutora Lumi sem revelar código pronto na etapa conceitual', () => {
    expect(SOCRATIC_LEVELS[1].badge).toContain('Nível 1');
    expect(SOCRATIC_LEVELS[2].badge).toContain('Nível 2');
    expect(SOCRATIC_LEVELS[3].badge).toContain('Nível 3');
    expect(SOCRATIC_LEVELS[1].reply).not.toContain('return valor * 2');
    expect(SOCRATIC_LEVELS[2].reply).not.toContain('return valor * 2');
  });

  it('respeita a distribuição canônica de 30 casas e itens da Torre de Desafios', () => {
    expect(TOWER_SQUARES).toHaveLength(30);
    const counts = TOWER_SQUARES.reduce<Record<string, number>>((acc, sq) => {
      acc[sq.type] = (acc[sq.type] ?? 0) + 1;
      return acc;
    }, {});
    expect(counts).toEqual({
      code: 18,
      quiz: 5,
      minigame: 3,
      item: 3,
      final: 1,
    });
    expect(TOWER_SQUARES[0].square).toBe(1);
    expect(TOWER_SQUARES[29]).toMatchObject({ square: 30, type: 'final' });
    expect(TOWER_SQUARES[29].arc).toBe(TOWER_TOTAL_ARC);

    for (let i = 1; i < TOWER_SQUARES.length; i += 1) {
      expect(TOWER_SQUARES[i].arc).toBeGreaterThan(TOWER_SQUARES[i - 1].arc);
    }

    for (const turn of TOWER_TURNS) {
      expect(DIE_FACE_ANGLES[turn.roll]).toBeDefined();
      expect(turn.toSquare).toBeGreaterThanOrEqual(1);
      expect(turn.toSquare).toBeLessThanOrEqual(30);
    }
  });

  it('configura exatamente 6 faces no dado 3D com a contagem exata de pips (1..6)', () => {
    for (const face of [1, 2, 3, 4, 5, 6] as const) {
      expect(DIE_FACE_ANGLES[face]).toBeDefined();
      const slots = DIE_FACE_PIP_SLOTS[face];
      expect(slots).toHaveLength(face);
      for (const idx of slots) {
        expect(idx).toBeGreaterThanOrEqual(0);
        expect(idx).toBeLessThanOrEqual(8);
      }
    }
  });

  it('renderiza as seções modulares da Lumi, Torre e Planos/FAQ/CTA com acessibilidade', () => {
    const lumiHtml = renderToStaticMarkup(
      React.createElement(LumiSection, { animationsEnabled: false, isPageVisible: true }),
    );
    expect(lumiHtml).toContain('id="tutoria-socratica"');
    expect(lumiHtml).toContain('Tutora Lumi na Nexus Code');
    expect(lumiHtml).toContain('Nível 1');
    expect(lumiHtml).toContain('Nível 2');
    expect(lumiHtml).toContain('Nível 3');

    const torreHtml = renderToStaticMarkup(
      React.createElement(TorreSection, { animationsEnabled: false, isPageVisible: true }),
    );
    expect(torreHtml).toContain('id="torre-guia"');
    expect(torreHtml).toContain('/nexus-home/torre-bg.jpg?v=2');
    expect(torreHtml).toContain('Rolar dado agora');
    expect(torreHtml).toContain('data-square="1"');
    expect(torreHtml).toContain('data-square="30"');

    const planosHtml = renderToStaticMarkup(
      React.createElement(PlanosFaqCtaSection, {
        isPrototypePreview: true,
        isFreeAlphaMode: false,
        proMonthlyLabel: 'R$ 39,90',
        proAnnualMonthlyLabel: 'R$ 29,90',
        proAnnualTotalLabel: 'R$ 358,80',
        faqItems: FAQ_ITEMS,
      }),
    );
    expect(planosHtml).toContain('id="planos"');
    expect(planosHtml).toContain('R$ 39,90');
    expect(planosHtml).toContain('id="duvidas"');
    expect(planosHtml).toContain('id="conta-gratuita"');
    expect(planosHtml).toContain('Protótipo para aprovação');
    expect(FAQ_ITEMS).toHaveLength(8);
    expect(PLAN_PRICES.pro.monthly).toBe(39.9);
  });

  it('renderiza a página completa do protótipo HeroCtaPrototypePage com todas as 8 seções em ordem', () => {
    const pageHtml = renderToStaticMarkup(React.createElement(HeroCtaPrototypePage));
    expect(pageHtml).toContain('Protótipo para revisão');
    const expectedIds = [
      'id="topo"',
      'id="sandbox-preview"',
      'id="por-dentro"',
      'id="tutoria-socratica"',
      'id="torre-guia"',
      'id="planos"',
      'id="duvidas"',
      'id="conta-gratuita"',
    ];
    let lastIndex = -1;
    for (const marker of expectedIds) {
      const idx = pageHtml.indexOf(marker);
      expect(idx).toBeGreaterThan(lastIndex);
      lastIndex = idx;
    }
  });
});
