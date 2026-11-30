import React from 'react';
import {
  registerRoot, Composition, AbsoluteFill, Sequence, OffthreadVideo, Audio,
  useCurrentFrame, useVideoConfig, spring, interpolate, staticFile,
} from 'remotion';

// Paleta da marca
export const COR = {
  vinho: '#6E1F2F',
  vinhoClaro: '#8E3445',
  marrom: '#5B3A29',
  creme: '#F6EDE3',
  nude: '#E8D3C0',
};

const fontes = `
@font-face{font-family:Poppins;font-weight:600;src:url(${staticFile('fonts/Poppins-SemiBold.woff2')})}
@font-face{font-family:Poppins;font-weight:700;src:url(${staticFile('fonts/Poppins-Bold.woff2')})}
@font-face{font-family:Poppins;font-weight:800;src:url(${staticFile('fonts/Poppins-ExtraBold.woff2')})}
@font-face{font-family:Script;src:url(${staticFile('fonts/MrsSaintDelafield-Regular.woff2')})}`;

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]/g, '');

// Agrupa palavras em blocos curtos (máx. 3 palavras ou pausa > 0.5s)
function blocos(words) {
  const out = [];
  let cur = [];
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (cur.length && (cur.length >= 3 || w.start - prev.end > 0.5 || /[.!?]$/.test(prev.w))) {
      out.push(cur); cur = [];
    }
    cur.push(w);
  });
  if (cur.length) out.push(cur);
  return out;
}

const Palavra = ({w, chave, fps}) => {
  const frame = useCurrentFrame();
  const t = frame / fps;
  const local = Math.round((w.start - w.blocoStart) * fps);
  const ativa = t >= w.start - w.blocoStart;
  const pop = spring({frame: frame - local, fps, config: {damping: 9, stiffness: 180, mass: 0.6}});
  if (chave && ativa) {
    const escala = interpolate(pop, [0, 1], [0.4, 1.12]);
    return (
      <span style={{
        display: 'inline-block', margin: '0 10px', padding: '4px 22px', borderRadius: 18,
        background: COR.vinho, color: COR.creme, fontWeight: 800,
        transform: `scale(${escala}) rotate(${ativa ? interpolate(pop, [0, 1], [-6, -2]) : 0}deg)`,
        boxShadow: '0 10px 30px rgba(60,15,25,.45)',
      }}>{w.w.toUpperCase()}</span>
    );
  }
  return (
    <span style={{
      display: 'inline-block', margin: '0 10px',
      color: ativa ? COR.creme : 'rgba(246,237,227,.55)',
      transform: `translateY(${ativa ? interpolate(pop, [0, 1], [12, 0]) : 12}px)`,
    }}>{chave ? w.w.toUpperCase() : w.w}</span>
  );
};

const Legendas = ({words, keywords}) => {
  const {fps} = useVideoConfig();
  const chaves = new Set(keywords.map(norm));
  return blocos(words).map((b, i) => {
    const ini = b[0].start;
    const fim = (blocos(words)[i + 1]?.[0].start ?? b[b.length - 1].end + 0.4);
    return (
      <Sequence key={i} from={Math.round(ini * fps)} durationInFrames={Math.max(1, Math.round((fim - ini) * fps))}>
        <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 520}}>
          <div style={{
            maxWidth: 940, textAlign: 'center', fontFamily: 'Poppins', fontWeight: 700, fontSize: 74,
            lineHeight: 1.25, textShadow: '0 4px 18px rgba(40,15,10,.85), 0 0 3px rgba(40,15,10,.9)',
          }}>
            {b.map((w, j) => (
              <Palavra key={j} w={{...w, blocoStart: ini}} chave={chaves.has(norm(w.w))} fps={fps} />
            ))}
          </div>
        </AbsoluteFill>
      </Sequence>
    );
  });
};

const Titulo = ({text, sub}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const ent = spring({frame, fps, config: {damping: 14}});
  const sai = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], {extrapolateLeft: 'clamp'});
  const sub2 = spring({frame: frame - 8, fps, config: {damping: 14}});
  return (
    <AbsoluteFill style={{alignItems: 'center', paddingTop: 300, opacity: sai}}>
      <div style={{
        background: `linear-gradient(135deg, ${COR.vinho}, ${COR.marrom})`, borderRadius: 28,
        padding: '26px 54px 30px', textAlign: 'center', boxShadow: '0 18px 50px rgba(40,10,10,.5)',
        transform: `translateY(${interpolate(ent, [0, 1], [-80, 0])}px) scale(${interpolate(ent, [0, 1], [0.8, 1])})`,
        opacity: ent,
      }}>
        <div style={{fontFamily: 'Poppins', fontWeight: 800, fontSize: 72, color: COR.creme, letterSpacing: 1}}>{text}</div>
        {sub && <div style={{
          fontFamily: 'Script', fontSize: 88, color: COR.nude, marginTop: -6, lineHeight: 1.1,
          opacity: sub2, transform: `translateY(${interpolate(sub2, [0, 1], [20, 0])}px)`,
        }}>{sub}</div>}
      </div>
    </AbsoluteFill>
  );
};

export const Edicao = ({video, words, keywords, titulos, musica, volMusica, sfx}) => {
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: `linear-gradient(160deg, ${COR.nude}, ${COR.marrom})`}}>
      <style>{fontes}</style>
      {video && <OffthreadVideo src={staticFile(video)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />}
      {/* vinheta suave pra dar leitura às legendas */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(40,12,12,.45) 100%)'}} />
      <Legendas words={words} keywords={keywords} />
      {titulos.map((t, i) => (
        <Sequence key={i} from={Math.round(t.start * fps)} durationInFrames={Math.round((t.end - t.start) * fps)}>
          <Titulo text={t.text} sub={t.sub} />
        </Sequence>
      ))}
      {musica && <Audio src={staticFile(musica)} volume={volMusica ?? 0.12} />}
      {(sfx || []).map((s, i) => (
        <Sequence key={i} from={Math.round(s.at * fps)}>
          <Audio src={staticFile(s.file)} volume={s.vol ?? 0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const Root = () => (
  <Composition
    id="Edicao" component={Edicao} fps={30} width={1080} height={1920} durationInFrames={150}
    defaultProps={{
      video: null, musica: null, sfx: [],
      keywords: ['pele', 'glow', 'segredo'],
      titulos: [{text: 'MINHA ROTINA', sub: 'de skincare', start: 0, end: 2.2}],
      words: 'O segredo pra uma pele com glow de verdade começa aqui'.split(' ')
        .map((w, i) => ({w, start: 0.3 + i * 0.38, end: 0.3 + i * 0.38 + 0.34})),
    }}
    calculateMetadata={({props}) => ({durationInFrames: props.duracao ? Math.ceil(props.duracao * 30) : 150})}
  />
);
registerRoot(Root);
