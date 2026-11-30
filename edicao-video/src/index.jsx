import React from 'react';
import {
  registerRoot, Composition, AbsoluteFill, Sequence, OffthreadVideo,
  useCurrentFrame, useVideoConfig, spring, interpolate, staticFile,
} from 'remotion';

// Paleta da marca
export const COR = {
  vinho: '#6E1F2F',
  marrom: '#4A2C1F',
  creme: '#F4ECE1',
  nude: '#E6D2BF',
};

const fontes = `
@font-face{font-family:Inter;font-weight:300;src:url(${staticFile('fonts/inter-latin-300-normal.woff2')})}
@font-face{font-family:Inter;font-weight:400;src:url(${staticFile('fonts/inter-latin-400-normal.woff2')})}
@font-face{font-family:Inter;font-weight:600;src:url(${staticFile('fonts/inter-latin-600-normal.woff2')})}
@font-face{font-family:Inter;font-weight:700;src:url(${staticFile('fonts/inter-latin-700-normal.woff2')})}
@font-face{font-family:Serif;font-style:normal;src:url(${staticFile('fonts/instrument-serif-latin-400-normal.woff2')})}
@font-face{font-family:Serif;font-style:italic;src:url(${staticFile('fonts/instrument-serif-latin-400-italic.woff2')})}
@font-face{font-family:Script;src:url(${staticFile('fonts/MrsSaintDelafield-Regular.woff2')})}`;

const SOMBRA = '0 2px 24px rgba(30,12,8,.55), 0 1px 3px rgba(30,12,8,.6)';
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]/g, '');

// ---------- Legendas ----------
function blocos(words) {
  const out = [];
  let cur = [];
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (cur.length && (cur.length >= 4 || w.start - prev.end > 0.45 || /[.!?,]$/.test(prev.w))) {
      out.push(cur); cur = [];
    }
    cur.push(w);
  });
  if (cur.length) out.push(cur);
  return out;
}

const Palavra = ({w, ini, chave}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = Math.round((w.start - ini) * fps);
  const ativa = frame >= local;
  const p = spring({frame: frame - local, fps, config: {damping: 8, stiffness: 200, mass: 0.55}});
  if (chave) {
    // "pop": a palavra-chave cresce em serifa itálica com quique
    return (
      <span style={{
        display: 'inline-block', margin: '0 12px', fontFamily: 'Serif', fontStyle: 'italic', fontWeight: 400,
        fontSize: 116, lineHeight: 0.9, letterSpacing: -1, color: COR.creme,
        transform: `scale(${ativa ? interpolate(p, [0, 1], [0.3, 1]) : 0.92}) translateY(${ativa ? 0 : 4}px)`,
        opacity: ativa ? 1 : 0.45,
      }}>{w.w.replace(/[,.!?]$/, '')}</span>
    );
  }
  return (
    <span style={{
      display: 'inline-block', margin: '0 9px',
      opacity: ativa ? 1 : 0.45,
      transform: `translateY(${ativa ? interpolate(p, [0, 1], [10, 0]) : 10}px)`,
    }}>{w.w}</span>
  );
};

const Legendas = ({words, keywords}) => {
  const {fps} = useVideoConfig();
  const chaves = new Set(keywords.map(norm));
  const bs = blocos(words);
  return bs.map((b, i) => {
    const ini = b[0].start;
    const fim = Math.min(bs[i + 1]?.[0].start ?? 1e9, b[b.length - 1].end + 0.6);
    return (
      <Sequence key={i} from={Math.round(ini * fps)} durationInFrames={Math.max(1, Math.round((fim - ini) * fps))}>
        <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 1340}}>
          <div style={{
            maxWidth: 900, textAlign: 'center', fontFamily: 'Inter', fontWeight: 600, fontSize: 60,
            lineHeight: 1.3, color: COR.creme, textShadow: SOMBRA, letterSpacing: -0.5,
          }}>
            {b.map((w, j) => <Palavra key={j} w={w} ini={ini} chave={chaves.has(norm(w.w))} />)}
          </div>
        </AbsoluteFill>
      </Sequence>
    );
  });
};

// ---------- Blocos de texto editoriais (títulos) ----------
const ESTILOS = {
  sans: {fontFamily: 'Inter', fontWeight: 300, fontSize: 62, letterSpacing: -1, lineHeight: 1.12},
  sansB: {fontFamily: 'Inter', fontWeight: 700, fontSize: 62, letterSpacing: -1, lineHeight: 1.12},
  caps: {fontFamily: 'Inter', fontWeight: 600, fontSize: 40, letterSpacing: 6, lineHeight: 1.3, textTransform: 'uppercase'},
  serif: {fontFamily: 'Serif', fontSize: 150, letterSpacing: -5, lineHeight: 0.86},
  serifI: {fontFamily: 'Serif', fontStyle: 'italic', fontSize: 150, letterSpacing: -4, lineHeight: 0.86},
  serifP: {fontFamily: 'Serif', fontStyle: 'italic', fontSize: 92, letterSpacing: -2, lineHeight: 0.95},
  script: {fontFamily: 'Script', fontSize: 230, lineHeight: 0.8},
  cupom: {fontFamily: 'Inter', fontWeight: 700, fontSize: 52, letterSpacing: 4, lineHeight: 1, display: 'inline-block',
    background: '#F4ECE1', color: '#6E1F2F', padding: '16px 28px', marginTop: 22, borderRadius: 4,
    outline: '2px dashed #6E1F2F', outlineOffset: -8, textShadow: 'none'},
};

// Uma linha: segmentos [{t:'texto', s:'serifI'}...]
const Linha = ({segs, delay, pop}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config: pop ? {damping: 9, stiffness: 170, mass: 0.6} : {damping: 18, stiffness: 90}});
  const blur = interpolate(p, [0, 1], [14, 0]);
  return (
    <div style={{
      opacity: interpolate(p, [0, 0.4], [0, 1], {extrapolateRight: 'clamp'}),
      transform: pop ? `scale(${interpolate(p, [0, 1], [0.55, 1])})` : `translateY(${interpolate(p, [0, 1], [40, 0])}px)`,
      filter: `blur(${blur}px)`, whiteSpace: 'nowrap',
    }}>
      {segs.map((s, i) => (
        <span key={i} style={{...ESTILOS[s.s || 'sans'], ...(s.cor ? {color: s.cor} : {})}}>{s.t}</span>
      ))}
    </div>
  );
};

const Bloco = ({linhas, pos = 'topo', align = 'center', caixa, delays}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const sai = interpolate(frame, [durationInFrames - 9, durationInFrames], [1, 0], {extrapolateLeft: 'clamp'});
  const pc = spring({frame, fps, config: {damping: 11, stiffness: 160}});
  const top = {topo: 170, meio: 560, baixo: 1080}[pos] ?? pos;
  const conteudo = linhas.map((l, i) => (
    <Linha key={i} segs={l.segs} pop={l.pop} delay={Math.round((delays?.[i] ?? i * 0.18) * fps)} />
  ));
  return (
    <AbsoluteFill style={{
      paddingTop: top, alignItems: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
      paddingLeft: 90, paddingRight: 90, opacity: sai,
    }}>
      {caixa ? (
        // selo recortado (inspirado no carimbo da referência)
        <div style={{
          background: caixa, padding: '34px 50px 38px', color: COR.creme, textAlign: align,
          transform: `scale(${interpolate(pc, [0, 1], [0.6, 1])}) rotate(${interpolate(pc, [0, 1], [-8, -3])}deg)`,
          opacity: interpolate(pc, [0, 0.3], [0, 1], {extrapolateRight: 'clamp'}),
          borderRadius: 6, outline: '2px dashed rgba(244,236,225,.45)', outlineOffset: -16,
          boxShadow: '0 20px 40px rgba(0,0,0,.35)',
        }}>{conteudo}</div>
      ) : (
        <div style={{color: COR.creme, textAlign: align, textShadow: SOMBRA}}>{conteudo}</div>
      )}
    </AbsoluteFill>
  );
};


// ---------- Capa (still 1080x1920; textos dentro da área segura 3:4 do grid) ----------
export const Capa = ({foto, blocos: bl}) => (
  <AbsoluteFill style={{background: COR.marrom}}>
    <style>{fontes}</style>
    <img src={staticFile(foto)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(35,15,10,.5) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 62%, rgba(35,15,10,.45) 100%)'}} />
    <AbsoluteFill style={{
      opacity: 0.08, mixBlendMode: 'overlay',
      backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")`,
    }} />
    {bl.map((b, i) => <Bloco key={i} {...b} delays={b.linhas.map(() => 0)} />)}
  </AbsoluteFill>
);

// ---------- Composição ----------
export const Edicao = ({video, words, keywords, blocos: bl, semLegenda}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: COR.marrom}}>
      <style>{fontes}</style>
      {video && <OffthreadVideo src={staticFile(video)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />}
      {/* leve vinheta no topo e na base pra dar leitura aos textos */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(35,15,10,.38) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 58%, rgba(35,15,10,.5) 100%)'}} />
      {/* granulado sutil, como nas referências */}
      <AbsoluteFill style={{
        opacity: 0.07, mixBlendMode: 'overlay',
        backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' seed='${frame % 8}'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")`,
      }} />
      {(bl || []).map((b, i) => (
        <Sequence key={i} from={Math.round(b.start * fps)} durationInFrames={Math.round((b.end - b.start) * fps)}>
          <Bloco {...b} />
        </Sequence>
      ))}
      {!semLegenda && <Legendas words={words} keywords={keywords} />}
    </AbsoluteFill>
  );
};

const Root = () => (
  <Composition
    id="Edicao" component={Edicao} fps={30} width={1080} height={1920} durationInFrames={150}
    defaultProps={{video: null, words: [], keywords: [], blocos: []}}
    calculateMetadata={({props}) => ({durationInFrames: props.duracao ? Math.ceil(props.duracao * 30) : 150})}
  />
);
const Raiz = () => (<>
  <Root />
  <Composition id="Capa" component={Capa} fps={30} width={1080} height={1920} durationInFrames={120}
    defaultProps={{foto: 'capa-foto.png', blocos: []}} />
</>);
registerRoot(Raiz);
