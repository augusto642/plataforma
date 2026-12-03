import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';

import HomePage from '../../../(public)/page';

async function renderHtml(element: React.ReactElement): Promise<string> {
  return new Promise((resolve, reject) => {
    let html = '';
    const sink = new PassThrough();
    sink.on('data', (chunk) => {
      html += chunk.toString();
    });
    sink.on('end', () => resolve(stripReactComments(html)));
    const { pipe } = renderToPipeableStream(element, {
      onAllReady() {
        pipe(sink);
      },
      onShellError(err) {
        reject(err);
      },
    });
  });
}

function stripReactComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

describe('landing — página inicial de produção', () => {
  it('skip link é o PRIMEIRO link da página e o <main> tem o id dele', async () => {
    const html = await renderHtml(React.createElement(HomePage));
    const firstAnchor = html.indexOf('<a ');
    expect(html.slice(firstAnchor, firstAnchor + 80)).toContain('href="#main-content"');
    expect(html).toContain('<main id="main-content"');
  });

  it('não exibe avisos de protótipo em produção', async () => {
    const html = await renderHtml(React.createElement(HomePage));
    expect(html).not.toContain('Protótipo para revisão');
    expect(html).not.toContain('Protótipo para aprovação');
    expect(html).not.toContain('Voltar para a página atual');
  });

  it('JSON-LD: 2 blocos (Organization e Product do Pro); Offer com PreOrder e sem AggregateRating', async () => {
    const html = await renderHtml(React.createElement(HomePage));
    const blocks = html.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) ?? [];
    expect(blocks.length).toBe(2);
    const all = blocks.join('\n');
    expect(all).toContain('"Organization"');
    expect(all).not.toContain('"FAQPage"');
    expect(all).not.toContain('"founder"');
    expect(all.split('"Product"').length - 1).toBe(1);
    expect(all).toContain('https://schema.org/PreOrder');
    expect(all).not.toContain('AggregateRating');
  });

  it('hero: H1, CTAs, vitrine ciclo-de-pratica.js e navegação principal', async () => {
    const html = await renderHtml(React.createElement(HomePage));
    expect(html).toContain('Aprenda lógica escrevendo código,');
    expect(html).toContain('não copiando tutorial.');
    expect(html).toContain('Testar desafio agora');
    expect(html).toContain('Criar conta grátis');
    expect(html).toContain('ciclo-de-pratica.js');
    expect(html).toContain('href="#sandbox-preview"');
    expect(html).toContain('href="#por-dentro"');
    expect(html).toContain('href="#tutoria-socratica"');
    expect(html).toContain('href="#torre-guia"');
    expect(html).toContain('href="#planos"');
    expect(html).toContain('href="#duvidas"');
  });

  it('estrutura das 8 seções em ordem cronológica com H2s e rodapé de produção', async () => {
    const html = await renderHtml(React.createElement(HomePage));
    const ids = [
      'id="topo"',
      'id="sandbox-preview"',
      'id="por-dentro"',
      'id="tutoria-socratica"',
      'id="torre-guia"',
      'id="planos"',
      'id="duvidas"',
      'id="conta-gratuita"',
    ];
    const positions = ids.map((id) => html.indexOf(id));
    positions.forEach((pos) => expect(pos).toBeGreaterThan(-1));
    for (let i = 1; i < positions.length; i += 1) {
      expect(positions[i]).toBeGreaterThan(positions[i - 1]);
    }
    expect((html.match(/<h2/g) ?? []).length).toBeGreaterThanOrEqual(7);
    expect(html).toContain('© 2026 Nexus Code · Aprenda programação na prática.');
  });

  it('seções interativas: 3 desafios, plataforma real, Lumi 3 níveis, Torre 30 casas e planos honestos', async () => {
    const html = await renderHtml(React.createElement(HomePage));
    expect(html).toContain('Devolva o dobro');
    expect(html).toContain('Minutos em segundos');
    expect(html).toContain('Maior de idade');
    expect(html).toContain('/nexus-home/ide-produto.png');
    expect(html).toContain('Tutora Lumi na Nexus Code');
    expect(html).toContain('A TRILHA DA TORRE');
    expect(html).toContain('data-square="30"');
    expect(html).toContain('R$');
    expect(html).toContain('39,90');
    expect(html).toContain('Preço a definir');
    expect(html).toContain('Cobrança ainda não ativada');
  });
});
