// Checks the hand-written cards and regenerates src/data/alts.json (moves that are
// also good, so the app can say "that works too" instead of marking them wrong).
//
//   npm i --prefix /tmp/sf stockfish
//   STOCKFISH=/tmp/sf/node_modules/stockfish/bin/stockfish-19-lite-single.js node scripts/verify-content.mjs
//
// Positions with up to 7 pieces use the Lichess tablebase API; the rest use Stockfish.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';
import { CARDS, compileLine } from '../src/cards.js';

const DEPTH = Number(process.env.DEPTH ?? 16);
if (!process.env.STOCKFISH) throw new Error('Set STOCKFISH to a Stockfish .js build');
const engine = spawn('node', [process.env.STOCKFISH]);
let buffer = '';
let onLine = () => {};
engine.stdout.on('data', (d) => {
  buffer += d;
  const lines = buffer.split('\n');
  buffer = lines.pop();
  lines.forEach((l) => onLine(l.trim()));
});
const send = (s) => engine.stdin.write(`${s}\n`);

/** Best moves for the side to move: [{ uci, cp }], best first. */
function analyse(fen, { multipv = 1, move } = {}) {
  return new Promise((resolve) => {
    const found = [];
    onLine = (l) => {
      const m = l.match(/ multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/);
      if (m) found[m[1] - 1] = { uci: m[4], cp: m[2] === 'cp' ? +m[3] : Math.sign(+m[3] || -1) * (10000 - Math.abs(+m[3])) };
      if (l.startsWith('bestmove')) resolve(found);
    };
    send(`setoption name MultiPV value ${multipv}`);
    send(`position fen ${fen}`);
    send(`go depth ${DEPTH}${move ? ` searchmoves ${move}` : ''}`);
  });
}

const RANK = { loss: 0, 'maybe-loss': 0, 'blessed-loss': 1, draw: 1, 'cursed-win': 1, 'maybe-win': 2, win: 2 };
async function tablebase(fen) {
  await new Promise((r) => setTimeout(r, 350));
  const res = await fetch(`https://tablebase.lichess.ovh/standard?fen=${fen.replaceAll(' ', '_')}`);
  if (!res.ok) throw new Error(`tablebase ${res.status}`);
  const j = await res.json();
  return { rank: RANK[j.category], moves: j.moves.map((m) => ({ uci: m.uci, rank: 2 - RANK[m.category] })) };
}
const pieces = (fen) => fen.split(' ')[0].replace(/[^a-z]/gi, '').length;

const alts = {};
const warn = (card, text) => console.log(`! ${card.id}: ${text}`);
const only = process.argv[2];
for (const card of CARDS.filter((c) => !c.rating && (!only || c.id.startsWith(only)))) {
  const isOpening = card.category === 'white' || card.category === 'black';
  if (card.kind === 'choice') {
    if (new Chess(card.fen).isGameOver()) continue;
    const [top] = await analyse(card.fen);
    let text = `choice eval ${top.cp} (best ${top.uci})`;
    if (card.best) {
      const m = new Chess(card.fen).move(card.best);
      const [played] = await analyse(card.fen, { move: m.lan });
      text += `, ${card.best} ${played.cp}`;
      if (top.cp - played.cp > 60) warn(card, `best move ${card.best} loses ${top.cp - played.cp}cp`);
    }
    console.log(`  ${card.id}: ${text}`);
    continue;
  }
  const moves = compileLine(card);
  for (const [ply, m] of moves.entries()) {
    const mine = m.color === card.side;
    if (pieces(m.before) <= 7) {
      const tb = await tablebase(m.before);
      const played = tb.moves.find((x) => x.uci === m.uci);
      if (played.rank < tb.rank) warn(card, `${m.san} (ply ${ply}) throws away the result`);
      if (mine) {
        const also = tb.moves.filter((x) => x.rank === tb.rank && x.uci !== m.uci).map((x) => x.uci);
        if (also.length) (alts[card.id] ??= {})[ply] = also;
      }
      continue;
    }
    const top = await analyse(m.before, { multipv: isOpening ? 1 : 5 });
    const [played] = top[0].uci === m.uci ? top : await analyse(m.before, { move: m.uci });
    const loss = top[0].cp - played.cp;
    if (mine && loss > 60) warn(card, `${m.san} (ply ${ply}) loses ${loss}cp; engine prefers ${top[0].uci} (${top[0].cp})`);
    if (mine && !isOpening) {
      const also = top.filter((x) => x.uci !== m.uci && top[0].cp - x.cp <= 30).map((x) => x.uci);
      if (also.length) (alts[card.id] ??= {})[ply] = also;
      console.log(`  ${card.id} ply ${ply} ${m.san}: ${played.cp} | ${top.map((x) => `${x.uci} ${x.cp}`).join(', ')}`);
    }
  }
  if (isOpening) {
    const last = moves.at(-1);
    if (new Chess(last.after).isGameOver()) continue;
    const [end] = await analyse(last.after);
    const cp = last.color === card.side ? -end.cp : end.cp;
    console.log(`  ${card.id}: final ${cp}, next ${end.uci}`);
    if (cp < -90) warn(card, `ends badly for the solver (${cp}cp)`);
  }
}
if (!only) fs.writeFileSync(new URL('../src/data/alts.json', import.meta.url), `${JSON.stringify(alts, null, 1)}\n`);
engine.kill();
