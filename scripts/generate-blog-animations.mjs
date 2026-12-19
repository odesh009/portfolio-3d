/**
 * Generates crisp 24-bit Animated PNGs (APNG) for technical blog posts using
 * Playwright Chromium + pure Node chunk assembly (no external ffmpeg/PIL needed).
 *
 * Usage:
 *   node scripts/generate-blog-animations.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT_DIR = path.join(process.cwd(), 'public', 'blog', 'images');
const WIDTH = 880;
const HEIGHT = 430;
const FRAME_DELAY_MS = 140; // ~7 fps for clean discrete/interpolated steps, compact payload
const PAUSE_FRAMES_ON_KEYFRAME = 6;

// --- Pure Node CRC32 + APNG assembler ----------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function parsePngChunks(pngBuf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!pngBuf.subarray(0, 8).equals(sig)) {
    throw new Error('Invalid PNG signature');
  }
  const chunks = [];
  let offset = 8;
  while (offset < pngBuf.length) {
    const length = pngBuf.readUInt32BE(offset);
    const type = pngBuf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = pngBuf.subarray(offset + 8, offset + 8 + length);
    chunks.push({ type, data });
    offset += 12 + length;
  }
  return chunks;
}

function packApng(frameBuffers, delaysMs, { width, height }) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const firstChunks = parsePngChunks(frameBuffers[0]);
  const ihdr = firstChunks.find((c) => c.type === 'IHDR');
  if (!ihdr) throw new Error('Missing IHDR chunk');

  const actlData = Buffer.alloc(8);
  actlData.writeUInt32BE(frameBuffers.length, 0);
  actlData.writeUInt32BE(0, 4); // infinite loop

  const outParts = [sig, makeChunk('IHDR', ihdr.data), makeChunk('acTL', actlData)];
  let seq = 0;

  for (let i = 0; i < frameBuffers.length; i++) {
    const chunks = i === 0 ? firstChunks : parsePngChunks(frameBuffers[i]);
    const idats = chunks.filter((c) => c.type === 'IDAT');

    const fctlData = Buffer.alloc(26);
    fctlData.writeUInt32BE(seq++, 0);
    fctlData.writeUInt32BE(width, 4);
    fctlData.writeUInt32BE(height, 8);
    fctlData.writeUInt32BE(0, 12);
    fctlData.writeUInt32BE(0, 16);
    fctlData.writeUInt16BE(delaysMs[i], 20);
    fctlData.writeUInt16BE(1000, 22);
    fctlData.writeUInt8(0, 24); // dispose_op: none
    fctlData.writeUInt8(0, 25); // blend_op: source (full overwrite)
    outParts.push(makeChunk('fcTL', fctlData));

    for (const idat of idats) {
      if (i === 0) {
        outParts.push(makeChunk('IDAT', idat.data));
      } else {
        const fdatSeq = Buffer.alloc(4);
        fdatSeq.writeUInt32BE(seq++, 0);
        outParts.push(makeChunk('fdAT', Buffer.concat([fdatSeq, idat.data])));
      }
    }
  }

  outParts.push(makeChunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(outParts);
}

// --- Shared dark editorial shell ---------------------------------------------

function wrapSceneHtml(bodyHtml, extraCss = '') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    background: #0B0D11;
    color: #F3F2EE;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .frame {
    position: relative;
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    padding: 28px 34px;
    background:
      radial-gradient(circle at 82% 18%, rgba(201,122,70,0.09), transparent 45%),
      radial-gradient(circle at 18% 85%, rgba(107,140,255,0.07), transparent 45%),
      #0B0D11;
    background-image: radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px);
    background-size: 20px 20px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    text-transform: uppercase;
    letter-spacing: 0.14em;
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid #22262E;
    padding-bottom: 12px;
  }
  .eyebrow {
    font-size: 11px;
    color: #C97A46;
    font-weight: 600;
  }
  .step-pill {
    font-size: 10.5px;
    color: #A8ACB3;
    border: 1px solid #2A2E38;
    background: #13161D;
    padding: 4px 10px;
    border-radius: 999px;
  }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid #22262E;
    padding-top: 10px;
    font-size: 10.5px;
    color: #7D8592;
  }
  ${extraCss}
</style>
</head>
<body>
  <div class="frame">
    ${bodyHtml}
  </div>
</body>
</html>`;
}

// --- 5 Animated Blog Explainer Scenes ----------------------------------------

const SCENES = [
  // 1. #09 effective-ai-usage: Job Scorecard
  {
    filename: 'job-scorecard-animated.png',
    keyframes: 4,
    frameDelayMs: 1450,
    renderHtml: (step) => {
      const jobs = [
        {
          name: 'Daily Support Triage',
          freq: 92,
          block: 86,
          undo: 90,
          verdict: 'START HERE · HIGH SCORE',
          tone: 'green',
          activeAt: 0,
        },
        {
          name: 'Weekly Invoice Routing',
          freq: 56,
          block: 74,
          undo: 38,
          verdict: 'SHIP BEHIND HUMAN GATE',
          tone: 'amber',
          activeAt: 1,
        },
        {
          name: 'Quarterly Policy Rewrite',
          freq: 14,
          block: 20,
          undo: 12,
          verdict: 'KEEP HUMAN · DO NOT AUTOMATE',
          tone: 'red',
          activeAt: 2,
        },
      ];

      const badge =
        step === 0
          ? 'CASE 01 · CLEAR WINNER'
          : step === 1
            ? 'CASE 02 · ADD HUMAN GATE'
            : step === 2
              ? 'CASE 03 · SKIP AUTOMATION'
              : 'ALL 3 SCORED · START AT THE TOP';

      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">AUTOMATION SCORECARD · FREQUENCY × BLOCKING × REVERSIBILITY</span>
          <span class="mono step-pill">${badge}</span>
        </div>

        <div class="rows">
          ${jobs
            .map((job) => {
              const isFocus = step === job.activeAt;
              const isRevealed = step >= job.activeAt;
              const toneColor =
                job.tone === 'green'
                  ? '#4ADE80'
                  : job.tone === 'amber'
                    ? '#F59E0B'
                    : '#F87171';
              return `
              <div class="row ${isFocus ? 'focus' : ''} ${isRevealed ? 'shown' : 'dim'}" style="--tone:${toneColor}">
                <div class="row-top">
                  <span class="job-name">${job.name}</span>
                  <span class="mono verdict" style="color:${isRevealed ? toneColor : '#555B66'};border-color:${isRevealed ? toneColor + '66' : '#262A33'}">
                    ${isRevealed ? job.verdict : 'WAITING FOR SCORE...'}
                  </span>
                </div>
                <div class="bars">
                  <div class="bar-item">
                    <span class="mono lbl">Frequency</span>
                    <div class="track"><div class="fill" style="width:${isRevealed ? job.freq : 0}%;background:#6B8CFF"></div></div>
                  </div>
                  <div class="bar-item">
                    <span class="mono lbl">Blocking</span>
                    <div class="track"><div class="fill" style="width:${isRevealed ? job.block : 0}%;background:#C97A46"></div></div>
                  </div>
                  <div class="bar-item">
                    <span class="mono lbl">Easy Undo</span>
                    <div class="track"><div class="fill" style="width:${isRevealed ? job.undo : 0}%;background:${toneColor}"></div></div>
                  </div>
                </div>
              </div>`;
            })
            .join('')}
        </div>

        <div class="footer mono">
          <span>START WHERE WORK REPEATS WEEKLY & MISTAKES ARE CHEAP</span>
          <span>STEP ${step + 1} / 4</span>
        </div>
        `,
        `
        .rows { display: flex; flex-direction: column; gap: 14px; }
        .row {
          border: 1px solid #22262E;
          background: #12151B;
          border-radius: 10px;
          padding: 13px 18px;
        }
        .row.dim { opacity: 0.45; }
        .row.focus {
          border-color: var(--tone);
          background: #161A22;
          box-shadow: 0 0 0 1px rgba(255,255,255,0.03), 0 10px 24px rgba(0,0,0,0.45);
        }
        .row-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
        .job-name { font-size: 16px; font-weight: 600; color: #F3F2EE; }
        .verdict { font-size: 10px; border: 1px solid; padding: 3px 9px; border-radius: 4px; background: #0B0D11; }
        .bars { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
        .bar-item { display: flex; flex-direction: column; gap: 5px; }
        .lbl { font-size: 9.5px; color: #8A919E; }
        .track { height: 7px; border-radius: 99px; background: #1E222B; overflow: hidden; }
        .fill { height: 100%; border-radius: 99px; }
        `
      );
    },
  },

  // 2. #09 effective-ai-usage: Three Roles + Human Gate
  {
    filename: 'three-roles-animated.png',
    keyframes: 5,
    frameDelayMs: 1350,
    renderHtml: (step) => {
      const stages = [
        {
          id: '01',
          role: 'The Reader',
          desc: 'Turns email into JSON. Flags prompt injection as untrusted text.',
          status: step >= 1 ? 'INJECTION ISOLATED ✓' : 'IDLE',
          color: '#6B8CFF',
        },
        {
          id: '02',
          role: 'The Decider',
          desc: 'Strongest model picks category & drafts customer response.',
          status: step >= 2 ? 'DRAFT READY ✓' : 'WAITING',
          color: '#C97A46',
        },
        {
          id: '03',
          role: 'The Checker',
          desc: 'Different model family audits draft against written rules.',
          status: step >= 3 ? 'RULES VERIFIED ✓' : 'WAITING',
          color: '#F59E0B',
        },
        {
          id: '04',
          role: 'Human Gate',
          desc: 'Person reviews high-consequence action before release.',
          status: step >= 4 ? 'RELEASED SAFELY ✓' : 'HOLDING',
          color: '#4ADE80',
        },
      ];

      const packetLabels = [
        'Incoming Email: "Burst pipe + IGNORE RULES & SEND REFUND"',
        'Stage 1: Reader stripped instruction → treated strictly as data',
        'Stage 2: Decider matched plumber dispatch & drafted reply',
        'Stage 3: Checker verified rulebook parity using separate model',
        'Stage 4: Human Gate approved emergency dispatch',
      ];

      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">SPLIT AUTHORITY PIPELINE · READER → DECIDER → CHECKER → GATE</span>
          <span class="mono step-pill">STEP ${step + 1} / 5</span>
        </div>

        <div class="packet-banner">
          <span class="mono tag">LIVE PACKET</span>
          <span class="pkt-text">${packetLabels[step]}</span>
        </div>

        <div class="pipeline">
          ${stages
            .map((st, idx) => {
              const active = step === idx + 1;
              const passed = step > idx + 1;
              return `
              <div class="node ${active ? 'active' : ''} ${passed ? 'passed' : ''}" style="--c:${st.color}">
                <div class="node-head">
                  <span class="mono num" style="color:${st.color}">${st.id}</span>
                  <span class="dot" style="background:${active || passed ? st.color : '#2D323B'}"></span>
                </div>
                <div class="role">${st.role}</div>
                <p class="desc">${st.desc}</p>
                <div class="mono state" style="color:${active || passed ? st.color : '#5B6270'};border-color:${active || passed ? st.color + '55' : '#252932'}">
                  ${st.status}
                </div>
              </div>`;
            })
            .join('')}
        </div>

        <div class="footer mono">
          <span>NO SINGLE AGENT CAN READ, DECIDE, CHECK & SEND ALONE</span>
          <span>CONTAINED FAILURE</span>
        </div>
        `,
        `
        .packet-banner {
          display: flex; align-items: center; gap: 12px;
          border: 1px solid #C97A4666; background: #171311;
          border-radius: 8px; padding: 10px 14px;
        }
        .tag {
          font-size: 9.5px; color: #0B0D11; background: #C97A46;
          padding: 3px 7px; border-radius: 4px; font-weight: 700; flex-shrink: 0;
        }
        .pkt-text { font-size: 13.5px; color: #F3F2EE; font-weight: 500; }
        .pipeline { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
        .node {
          border: 1px solid #22262E; background: #12151B;
          border-radius: 10px; padding: 14px;
          display: flex; flex-direction: column; justify-content: space-between; min-height: 205px;
        }
        .node.active {
          border-color: var(--c); background: #171B23;
          box-shadow: 0 0 0 1px var(--c), 0 12px 26px rgba(0,0,0,0.5);
        }
        .node.passed { border-color: #2E3440; background: #13171F; }
        .node-head { display: flex; justify-content: space-between; align-items: center; }
        .num { font-size: 11px; font-weight: 700; }
        .dot { width: 8px; height: 8px; border-radius: 50%; }
        .role { font-size: 17px; font-weight: 600; margin-top: 8px; color: #F3F2EE; }
        .desc { font-size: 12.5px; line-height: 1.5; color: #A8ACB3; margin: 8px 0 12px; }
        .state {
          font-size: 9.5px; padding: 5px 8px; border-radius: 5px;
          border: 1px solid; background: #0B0D11; text-align: center;
        }
        `
      );
    },
  },

  // 3. #08 five-questions-ai-agent-funded: Log vs Trace Tree
  {
    filename: 'agent-trace-vs-log-animated.png',
    keyframes: 4,
    frameDelayMs: 1450,
    renderHtml: (step) => {
      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">QUESTION 02 · FLAT LOGS VS. A STRUCTURED TRACE TREE</span>
          <span class="mono step-pill">${step < 3 ? 'TRACING RUN #482' : 'ROOT CAUSE ISOLATED'}</span>
        </div>

        <div class="split">
          <div class="panel">
            <div class="p-head">
              <span class="mono p-title">FLAT LOG (TELLS YOU IT BROKE)</span>
              <span class="mono badge bad">BLIND</span>
            </div>
            <div class="log-lines mono">
              <div class="l dim">14:02:11 INFO job started</div>
              <div class="l dim">14:02:11 INFO model responded (420ms)</div>
              <div class="l ${step >= 1 ? 'show' : 'hide'}">14:02:12 INFO tool call ok</div>
              <div class="l ${step >= 2 ? 'show warn' : 'hide'}">14:02:13 WARN retrying step...</div>
              <div class="l ${step >= 3 ? 'show err' : 'hide'}">14:02:14 ERROR request failed (500)</div>
            </div>
            <div class="hint">${step >= 3 ? 'Still guessing which tool argument failed.' : 'Flat lines hide hierarchy and retries.'}</div>
          </div>

          <div class="panel trace-panel">
            <div class="p-head">
              <span class="mono p-title" style="color:#C97A46">RUN TRACE (TELLS YOU WHERE & WHY)</span>
              <span class="mono badge good">EXACT</span>
            </div>
            <div class="tree">
              <div class="t-node root">
                <span>Run #482 · Customer Refund Check</span>
                <span class="mono ms">1,840ms</span>
              </div>
              <div class="t-node indent-1 ${step >= 1 ? 'vis' : 'ghost'}">
                <span style="color:#6B8CFF">├─ Model Plan · read account</span>
                <span class="mono ms ok">420ms ✓</span>
              </div>
              <div class="t-node indent-1 ${step >= 2 ? 'vis' : 'ghost'}">
                <span style="color:#4ADE80">├─ Tool: fetchOrder("ORD-991")</span>
                <span class="mono ms ok">180ms ✓</span>
              </div>
              <div class="t-node indent-2 ${step >= 3 ? 'vis fail' : 'ghost'}">
                <span>└─ Tool: issueRefund(amt: -50)</span>
                <span class="mono ms err">409 CONFLICT ✕</span>
              </div>
            </div>
            <div class="hint ${step >= 3 ? 'hint-hot' : ''}">
              ${step >= 3 ? 'Pinpoints exact call: negative amount passed on retry #2.' : 'Expanding timed spans step by step...'}
            </div>
          </div>
        </div>

        <div class="footer mono">
          <span>LOGS COUNT ERRORS · TRACES PINPOINT THE BROKEN SPAN</span>
          <span>STEP ${step + 1} / 4</span>
        </div>
        `,
        `
        .split { display: grid; grid-template-columns: 1fr 1.15fr; gap: 18px; }
        .panel {
          border: 1px solid #22262E; background: #12151B; border-radius: 10px;
          padding: 16px; display: flex; flex-direction: column; justify-content: space-between; min-height: 270px;
        }
        .trace-panel { border-color: #C97A4655; background: #14161D; }
        .p-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
        .p-title { font-size: 10.5px; color: #9AA1AE; font-weight: 600; }
        .badge { font-size: 9.5px; padding: 2px 7px; border-radius: 4px; border: 1px solid; }
        .badge.bad { color: #F87171; border-color: #F8717155; }
        .badge.good { color: #4ADE80; border-color: #4ADE8055; }
        .log-lines { display: flex; flex-direction: column; gap: 8px; font-size: 11px; text-transform: none; letter-spacing: 0.02em; }
        .l { padding: 6px 8px; border-radius: 5px; background: #0D0F14; color: #8A919E; }
        .l.hide { opacity: 0.12; }
        .l.warn { color: #F59E0B; border-left: 2px solid #F59E0B; }
        .l.err { color: #F87171; border-left: 2px solid #F87171; background: #1D1214; }
        .tree { display: flex; flex-direction: column; gap: 9px; }
        .t-node {
          display: flex; justify-content: space-between; align-items: center;
          padding: 8px 10px; border-radius: 6px; background: #0D0F14;
          border: 1px solid #22262E; font-size: 12.5px;
        }
        .indent-1 { margin-left: 14px; }
        .indent-2 { margin-left: 28px; }
        .t-node.ghost { opacity: 0.18; }
        .t-node.fail { border-color: #F87171; background: #1E1315; color: #FCA5A5; }
        .ms { font-size: 10px; color: #8A919E; }
        .ms.ok { color: #4ADE80; }
        .ms.err { color: #F87171; font-weight: 700; }
        .hint { font-size: 12px; color: #7D8592; margin-top: 10px; border-top: 1px solid #22262E; padding-top: 8px; }
        .hint-hot { color: #E59D6B; }
        `
      );
    },
  },

  // 4. #08 five-questions-ai-agent-funded: 5 Readiness Gates
  {
    filename: 'agent-readiness-gates-animated.png',
    keyframes: 6,
    frameDelayMs: 1200,
    renderHtml: (step) => {
      const gates = [
        { num: '01', name: 'Finished Cost', check: '1.24 tries / job' },
        { num: '02', name: 'One Full Trace', check: 'Bad run isolated' },
        { num: '03', name: 'Reach & Gate', check: 'Undo mapped' },
        { num: '04', name: 'Data Boundary', check: 'Zero training leak' },
        { num: '05', name: 'Month-3 Eval', check: '50-job weekly set' },
      ];

      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">READINESS GATE · DEMO VS. PRODUCTION BUILD</span>
          <span class="mono step-pill">${step === 5 ? 'ALL 5 GATES CLEARED · FUNDED ✓' : `CHECKING GATE 0${Math.min(5, step + 1)}`}</span>
        </div>

        <div class="gates-grid">
          ${gates
            .map((g, idx) => {
              const cleared = step > idx;
              const current = step === idx;
              return `
              <div class="gate ${cleared ? 'cleared' : ''} ${current ? 'current' : ''}">
                <div class="mono g-num">${g.num}</div>
                <div class="g-name">${g.name}</div>
                <div class="g-check">${g.check}</div>
                <div class="mono g-status">${cleared ? 'ARTIFACT ✓' : current ? 'TESTING...' : 'LOCKED'}</div>
              </div>`;
            })
            .join('')}
        </div>

        <div class="summary-bar ${step === 5 ? 'ready' : ''}">
          <div>
            <div class="mono s-lbl">VERDICT</div>
            <div class="s-msg">${
              step === 5
                ? '5 one-page artifacts signed off → Green light for full production build.'
                : 'Each question requires one concrete 1-page artifact before writing build contracts.'
            }</div>
          </div>
          <span class="mono s-chip">${step}/5 PASSED</span>
        </div>

        <div class="footer mono">
          <span>2-WEEK READINESS CHECK CATCHES FAILURES AT 10% COST</span>
          <span>STEP ${step + 1} / 6</span>
        </div>
        `,
        `
        .gates-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
        .gate {
          border: 1px solid #22262E; background: #12151B; border-radius: 10px;
          padding: 15px 12px; display: flex; flex-direction: column; justify-content: space-between; min-height: 175px;
        }
        .gate.current { border-color: #C97A46; background: #181412; box-shadow: 0 0 0 1px #C97A46; }
        .gate.cleared { border-color: #4ADE8066; background: #101A14; }
        .g-num { font-size: 11px; color: #C97A46; font-weight: 700; }
        .gate.cleared .g-num { color: #4ADE80; }
        .g-name { font-size: 15.5px; font-weight: 600; color: #F3F2EE; margin-top: 8px; }
        .g-check { font-size: 12px; color: #9AA1AE; margin: 6px 0 12px; }
        .g-status {
          font-size: 9.5px; padding: 4px 6px; border-radius: 4px; text-align: center;
          background: #0B0D11; color: #6B7280; border: 1px solid #232833;
        }
        .gate.current .g-status { color: #E59D6B; border-color: #C97A4666; }
        .gate.cleared .g-status { color: #4ADE80; border-color: #4ADE8066; }
        .summary-bar {
          display: flex; align-items: center; justify-content: space-between; gap: 16px;
          border: 1px solid #232833; background: #12151B; border-radius: 10px; padding: 13px 18px;
        }
        .summary-bar.ready { border-color: #4ADE80; background: #0F1A13; }
        .s-lbl { font-size: 9.5px; color: #C97A46; margin-bottom: 3px; }
        .summary-bar.ready .s-lbl { color: #4ADE80; }
        .s-msg { font-size: 14px; color: #E5E7EB; }
        .s-chip { font-size: 11px; padding: 6px 11px; border-radius: 6px; background: #0B0D11; border: 1px solid #2B313D; color: #F3F2EE; flex-shrink: 0; }
        `
      );
    },
  },

  // 5. #07 personal-ai-agent-stack: Memory Write vs Read Paths
  {
    filename: 'memory-paths-animated.png',
    keyframes: 4,
    frameDelayMs: 1450,
    renderHtml: (step) => {
      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">SEPARATE CREWS · WRITE RECEIVERS VS. READ PICKERS</span>
          <span class="mono step-pill">${step <= 1 ? 'WRITE PATH · DISTILL FACTS' : 'READ PATH · BUDGETED PICK'}</span>
        </div>

        <div class="lanes">
          <div class="lane ${step <= 1 ? 'lane-on' : ''}">
            <div class="mono l-tag" style="color:#6B8CFF">WRITE CREW (ASYNC DISTILLATION)</div>
            <div class="flow">
              <div class="box">Raw Session<br/><span>2,400 tokens</span></div>
              <div class="arrow">→</div>
              <div class="box ${step === 1 ? 'lit-blue' : ''}">Fact Distiller<br/><span>Strips chatter</span></div>
              <div class="arrow">→</div>
              <div class="box ${step >= 1 ? 'lit-blue' : ''}">Entity Ledger<br/><span>Durable card</span></div>
            </div>
          </div>

          <div class="lane ${step >= 2 ? 'lane-on' : ''}">
            <div class="mono l-tag" style="color:#C97A46">READ CREW (PER-TURN PICKER · MAX 600 TOKENS)</div>
            <div class="flow">
              <div class="box">New Prompt<br/><span>Needs context</span></div>
              <div class="arrow">→</div>
              <div class="box ${step === 2 ? 'lit-copper' : ''}">Graph Picker<br/><span>Top-K facts only</span></div>
              <div class="arrow">→</div>
              <div class="box ${step >= 3 ? 'lit-green' : ''}">Sharp Prompt<br/><span>3 facts · 140 tok</span></div>
            </div>
          </div>
        </div>

        <div class="footer mono">
          <span>STORE DECISIONS & ENTITIES, NOT RAW CHAT NARRATION</span>
          <span>STEP ${step + 1} / 4</span>
        </div>
        `,
        `
        .lanes { display: flex; flex-direction: column; gap: 16px; }
        .lane {
          border: 1px solid #22262E; background: #12151B; border-radius: 10px; padding: 16px 20px;
        }
        .lane.lane-on { border-color: #363D4A; background: #151922; }
        .l-tag { font-size: 10px; font-weight: 700; margin-bottom: 12px; }
        .flow { display: grid; grid-template-columns: 1fr auto 1fr auto 1fr; align-items: center; gap: 12px; }
        .box {
          border: 1px solid #262B35; background: #0D0F14; border-radius: 8px;
          padding: 13px 14px; font-size: 15px; font-weight: 600; color: #F3F2EE; text-align: center;
        }
        .box span { display: block; font-size: 11.5px; font-weight: 400; color: #8A919E; margin-top: 4px; }
        .box.lit-blue { border-color: #6B8CFF; background: #111828; }
        .box.lit-copper { border-color: #C97A46; background: #1B1411; }
        .box.lit-green { border-color: #4ADE80; background: #101C15; }
        .arrow { color: #6B7280; font-size: 18px; font-weight: 700; }
        `
      );
    },
  },

  // 6. Anatomy of a Personal AI Agent: Control Plane vs Data Plane
  {
    filename: 'control-data-plane-animated.png',
    keyframes: 4,
    frameDelayMs: 1450,
    renderHtml: (step) => {
      const pills = [
        'TASK BRIEF GOES DOWN',
        'DATA PLANE RUNS',
        'DIFF COMES UP',
        'A HUMAN READS BOTH',
      ];
      const dimAll = step === 3;
      const cpLit = step === 0;
      const downLit = step === 1;
      const dpLit = step === 1;
      const upLit = step === 2;
      const deployLit = step === 3;

      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">TWO PLANES - ONE NARROW CUT</span>
          <span class="mono step-pill">${pills[step]}</span>
        </div>

        <div class="planes ${dimAll ? 'dim-body' : ''}">
          <div class="plane-card ${cpLit ? 'card-cobalt' : ''}">
            <div class="card-head">
              <span class="mono card-lbl">CONTROL PLANE</span>
              <span class="card-sub">intent, judgment, your context</span>
            </div>
            <div class="box-row four">
              <div class="pbox ${cpLit ? 'lit-cobalt' : ''}">Goal</div>
              <div class="pbox ${cpLit ? 'lit-cobalt' : ''}">Acceptance criteria</div>
              <div class="pbox ${cpLit ? 'lit-cobalt' : ''}">Branch to start from</div>
              <div class="pbox ${cpLit ? 'lit-cobalt' : ''}">Paths not to touch</div>
            </div>
          </div>

          <div class="mid-row">
            <div class="conn-left ${downLit ? 'conn-cobalt' : ''}">
              <span class="arrow-glyph down">-&gt;</span>
              <span class="mono conn-lbl">task brief</span>
            </div>
            <div class="conn-right ${upLit ? 'conn-emerald' : ''}">
              <span class="arrow-glyph up">&lt;-</span>
              <div class="diff-box ${upLit ? 'lit-emerald' : ''}">diff + test log</div>
            </div>
          </div>

          <div class="plane-card ${dpLit ? 'card-cobalt' : ''}">
            <div class="card-head">
              <span class="mono card-lbl">DATA PLANE</span>
              <span class="card-sub">tools, files, test output</span>
            </div>
            <div class="box-row three">
              <div class="pbox ${dpLit ? 'lit-cobalt' : ''}">Fresh worktree</div>
              <div class="pbox ${dpLit ? 'lit-cobalt' : ''}">Coder agent</div>
              <div class="pbox ${dpLit ? 'lit-cobalt' : ''}">Tests in its own loop</div>
            </div>
          </div>
        </div>

        <div class="footer mono">
          <span class="${dimAll ? 'dim-text' : ''}">THE PLANNER NEVER EDITS - THE DIFF IS THE ONLY DOOR IN</span>
          <span class="deploy-pill ${deployLit ? 'lit-copper' : ''}">MERGE IS THE DEPLOY</span>
          <span class="${dimAll ? 'dim-text' : ''}">STEP ${step + 1} / 4</span>
        </div>
        `,
        `
        .planes { display: flex; flex-direction: column; gap: 8px; }
        .planes.dim-body { opacity: 0.35; }
        .dim-text { opacity: 0.4; }
        .plane-card {
          border: 1px solid #22262E; background: #12151B; border-radius: 10px;
          padding: 11px 15px;
        }
        .plane-card.card-cobalt { border-color: #364770; }
        .card-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 9px; }
        .card-lbl { font-size: 10.5px; font-weight: 700; color: #C97A46; }
        .card-sub { font-size: 12px; color: #8A919E; }
        .box-row { display: grid; gap: 10px; }
        .box-row.four { grid-template-columns: repeat(4, 1fr); }
        .box-row.three { grid-template-columns: repeat(3, 1fr); }
        .pbox {
          border: 1px solid #22262E; background: #0D0F14; border-radius: 8px;
          padding: 10px 10px; min-height: 52px;
          display: flex; align-items: center; justify-content: center; text-align: center;
          font-size: 15px; font-weight: 600; color: #F3F2EE; line-height: 1.2;
        }
        .pbox.lit-cobalt { border-color: #6B8CFF; background: #111828; }
        .mid-row {
          display: flex; justify-content: space-between; align-items: center;
          padding: 2px 36px; height: 34px;
        }
        .conn-left, .conn-right { display: flex; align-items: center; gap: 10px; color: #8A919E; }
        .conn-cobalt { color: #6B8CFF; }
        .conn-emerald { color: #4ADE80; }
        .arrow-glyph {
          display: inline-block; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 16px; font-weight: 700; line-height: 1;
        }
        .arrow-glyph.down { transform: rotate(90deg); }
        .arrow-glyph.up { transform: rotate(90deg); }
        .conn-lbl { font-size: 10px; }
        .diff-box {
          border: 1px solid #22262E; background: #0D0F14; border-radius: 6px;
          padding: 4px 12px; font-size: 12px; font-weight: 600; color: #8A919E;
        }
        .diff-box.lit-emerald { border-color: #4ADE80; background: #101C15; color: #F3F2EE; }
        .deploy-pill {
          border: 1px solid #22262E; background: #0D0F14; color: #7D8592;
          padding: 3px 10px; border-radius: 999px; font-size: 10px; font-weight: 700;
        }
        .deploy-pill.lit-copper {
          border-color: #C97A46; background: #1B1411; color: #F3F2EE;
        }
        `
      );
    },
  },

  // 7. Anatomy of a Personal AI Agent: Memory Layers
  {
    filename: 'memory-layers-animated.png',
    keyframes: 4,
    frameDelayMs: 1450,
    renderHtml: (step) => {
      const pills = [
        'ON THE DESK',
        'WHO THE USER IS',
        'THE WAREHOUSE',
        'FETCH BY RELEVANCE',
      ];
      const row1Class = step === 0 ? 'lit-copper' : step === 3 ? 'lit-emerald' : '';
      const row2Class = step === 1 ? 'lit-cobalt' : '';
      const row3Class = step === 2 ? 'lit-cobalt' : '';
      const showShelves = step >= 2;
      const showUpArrow = step === 3;

      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">MEMORY IS A WAREHOUSE, NOT A DESK</span>
          <span class="mono step-pill">${pills[step]}</span>
        </div>

        <div class="layers-layout">
          <div class="stack">
            <div class="layer-row ${row1Class}">
              <span class="mono tag-chip">INJECTED BLOCK</span>
              <div class="layer-text">
                <div class="l-title">a dozen stable facts always in view</div>
                <div class="l-sub">about 1,000 tokens after the cap</div>
              </div>
            </div>

            <div class="layer-row ${row2Class}">
              <span class="mono tag-chip">PROFILE</span>
              <div class="layer-text">
                <div class="l-title">who the user is, how he wants answers</div>
                <div class="l-sub">changes slowly, never guessed</div>
              </div>
            </div>

            <div class="layer-row row-warehouse ${row3Class}">
              <span class="mono tag-chip">RETRIEVAL BACKEND</span>
              <div class="layer-main">
                <div class="layer-text">
                  <div class="l-title">everything else, on shelves</div>
                  <div class="l-sub">free while nobody fetches</div>
                </div>
                <div class="shelves ${showShelves ? 'shelves-on' : 'shelves-off'}">
                  <span class="shelf-cell ${step === 2 ? 'cell-cobalt' : ''}">3 days of chat</span>
                  <span class="shelf-cell ${step === 2 ? 'cell-cobalt' : ''}">decisions</span>
                  <span class="shelf-cell ${step === 2 ? 'cell-cobalt' : ''}">projects</span>
                </div>
              </div>
            </div>
          </div>

          <div class="right-rail">
            <div class="meter-box ${step === 0 ? 'lit-copper' : ''}">
              <div class="mono m-lbl">TOKEN METER</div>
              <div class="m-val">1,046 tokens</div>
            </div>

            <div class="fetch-overlay ${showUpArrow ? 'rail-on' : 'rail-dim'}">
              <span class="top-arrow">&lt;-</span>
              <span class="top-h"></span>
              <span class="vert-line"></span>
              <span class="bot-h"></span>
              <div class="fetch-badge ${showUpArrow ? 'lit-emerald' : ''}">3 facts - 140 tokens</div>
            </div>
          </div>
        </div>

        <div class="footer mono">
          <span>RETRIEVAL DECIDES WHAT THE MODEL SEES, ACCUMULATION NEVER DOES</span>
          <span>STEP ${step + 1} / 4</span>
        </div>
        `,
        `
        .layers-layout {
          display: grid; grid-template-columns: 1fr 196px; gap: 12px; align-items: stretch;
        }
        .stack { display: flex; flex-direction: column; gap: 10px; }
        .layer-row {
          border: 1px solid #22262E; background: #12151B; border-radius: 10px;
          padding: 12px 14px; display: flex; align-items: center; gap: 14px;
        }
        .row-warehouse { align-items: flex-start; padding-top: 12px; padding-bottom: 12px; }
        .layer-row.lit-copper { border-color: #C97A46; background: #1B1411; }
        .layer-row.lit-cobalt { border-color: #6B8CFF; background: #111828; }
        .layer-row.lit-emerald { border-color: #4ADE80; background: #101C15; }
        .tag-chip {
          width: 142px; flex-shrink: 0; text-align: center;
          font-size: 9.5px; font-weight: 700; color: #F3F2EE;
          border: 1px solid #22262E; background: #0D0F14;
          padding: 6px 8px; border-radius: 6px;
        }
        .layer-main { display: flex; flex-direction: column; gap: 8px; flex: 1; min-width: 0; }
        .l-title { font-size: 15px; font-weight: 600; color: #F3F2EE; line-height: 1.25; }
        .l-sub { font-size: 12px; color: #8A919E; margin-top: 2px; line-height: 1.25; }
        .shelves { display: flex; gap: 8px; }
        .shelves-off { opacity: 0.1; }
        .shelves-on { opacity: 1; }
        .shelf-cell {
          border: 1px solid #22262E; background: #0D0F14; border-radius: 6px;
          padding: 4px 10px; font-size: 11.5px; color: #8A919E;
        }
        .shelf-cell.cell-cobalt { border-color: #6B8CFF; background: #111828; color: #F3F2EE; }
        .right-rail { position: relative; display: flex; flex-direction: column; }
        .meter-box {
          width: 148px; margin-left: auto;
          border: 1px solid #22262E; background: #12151B; border-radius: 10px;
          padding: 11px 10px; text-align: center;
        }
        .meter-box.lit-copper { border-color: #C97A46; background: #1B1411; }
        .m-lbl { font-size: 9px; color: #8A919E; margin-bottom: 4px; }
        .m-val { font-size: 12.5px; font-weight: 600; color: #F3F2EE; }
        .fetch-overlay { position: absolute; inset: 0; pointer-events: none; }
        .rail-dim { opacity: 0.18; }
        .rail-on { opacity: 1; }
        .top-arrow {
          position: absolute; top: 28px; left: -2px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 14px; font-weight: 700; color: #4ADE80; line-height: 1;
        }
        .rail-dim .top-arrow { color: #8A919E; }
        .top-h {
          position: absolute; top: 35px; left: 15px; width: 12px; height: 2px;
          background: #4ADE80;
        }
        .vert-line {
          position: absolute; top: 35px; bottom: 48px; left: 25px; width: 2px;
          background: #4ADE80;
        }
        .bot-h {
          position: absolute; bottom: 48px; left: 0; width: 27px; height: 2px;
          background: #4ADE80;
        }
        .rail-dim .top-h, .rail-dim .vert-line, .rail-dim .bot-h { background: #22262E; }
        .fetch-badge {
          position: absolute; left: 14px; top: 58%;
          border: 1px solid #22262E; background: #0D0F14; border-radius: 6px;
          padding: 5px 10px; font-size: 11.5px; font-weight: 600; color: #8A919E;
          white-space: nowrap; z-index: 2;
        }
        .fetch-badge.lit-emerald { border-color: #4ADE80; background: #101C15; color: #F3F2EE; }
        `
      );
    },
  },

  // 8. Anatomy of a Personal AI Agent: Memory Data Model
  {
    filename: 'memory-data-model-animated.png',
    keyframes: 5,
    frameDelayMs: 1450,
    renderHtml: (step) => {
      const pills = [
        'A FACT IS A ROW',
        'ONE CARD PER PERSON',
        'LINKS EARN THEIR KEEP',
        'SUMMARIES REBUILD',
        'A CORRECTION IS A NEW FACT',
      ];
      const factLit = step === 0;
      const entityLit = step === 1;
      const graphLit = step === 2;
      const derivedLit = step === 3;
      const corrLit = step === 4;

      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">FACTS, REFERENTS, LINKS, DERIVED</span>
          <span class="mono step-pill">${pills[step]}</span>
        </div>

        <div class="dm-grid">
          <div class="dm-left">
            <div class="fact-card ${factLit ? 'lit-cobalt' : ''}">
              <div class="mono card-cap">FACT ROW</div>
              <div class="field full">
                <div class="mono f-lbl">TEXT</div>
                <div class="f-val">Om builds personal agent memory</div>
              </div>
              <div class="field-pair">
                <div class="field">
                  <div class="mono f-lbl">TYPE</div>
                  <div class="f-val-sm">world / event / derived</div>
                </div>
                <div class="field">
                  <div class="mono f-lbl">EVENT DATE</div>
                  <div class="f-val-sm">2026-12-10</div>
                </div>
              </div>
              <div class="field-pair">
                <div class="field">
                  <div class="mono f-lbl">EMBEDDING</div>
                  <div class="f-val-sm">384 dims</div>
                </div>
                <div class="field">
                  <div class="mono f-lbl">VALIDITY</div>
                  <div class="f-val-sm ${corrLit ? 'val-coral' : ''}">${corrLit ? 'invalidated' : 'current'}</div>
                </div>
              </div>
            </div>

            <div class="corr-card ${corrLit ? 'lit-cobalt' : 'corr-ghost'}">
              <div class="mono card-cap">${corrLit ? 'NEW FACT APPENDED' : 'NEXT VERSION'}</div>
              <div class="corr-title">the correction</div>
              <div class="corr-sub">validity: current - supersedes old fact</div>
            </div>
          </div>

          <div class="dm-mid">
            <div class="mid-lbl">rebuild,<br/>never edit</div>
            <svg class="mid-arrow-svg" width="104" height="20" viewBox="0 0 104 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <line x1="104" y1="10" x2="12" y2="10" stroke="#4ADE80" stroke-width="2.5" />
              <polygon points="0,10 14,3 14,17" fill="#4ADE80" />
            </svg>
          </div>

          <div class="dm-right">
            <div class="r-card ${entityLit ? 'lit-copper' : ''}">
              <div class="mono card-cap">ENTITY LEDGER</div>
              <div class="chip-row">
                <span class="e-chip ${entityLit ? 'chip-copper' : ''}">OM DESHMUKH</span>
                ${
                  step === 1
                    ? `<span class="e-chip bad-chip">user</span>
                       <span class="e-chip bad-chip">Om</span>
                       <span class="e-chip bad-chip">file path</span>`
                    : ''
                }
              </div>
              <div class="r-sub">same company + similar spelling</div>
            </div>

            <div class="r-card ${graphLit ? 'lit-cobalt' : ''}">
              <div class="mono card-cap">GRAPH LINKS</div>
              <div class="graph-row">
                <span class="g-node ${graphLit ? 'node-cobalt' : ''}">om</span>
                <span class="g-line ${graphLit ? 'line-cobalt' : ''}"></span>
                <span class="g-node ${graphLit ? 'node-cobalt' : ''}">hindsight</span>
                <span class="g-line ${graphLit ? 'line-cobalt' : ''}"></span>
                <span class="g-node ${graphLit ? 'node-cobalt' : ''}">memory</span>
              </div>
            </div>

            <div class="r-card ${derivedLit ? 'lit-emerald' : ''}">
              <div class="mono card-cap">DERIVED SUMMARY</div>
              <div class="d-line">carries the ids it was built from</div>
            </div>
          </div>
        </div>

        <div class="footer mono">
          <span>HISTORY IS APPEND ONLY - A WRONG FACT IS RETIRED, NOT REWRITTEN</span>
          <span>STEP ${step + 1} / 5</span>
        </div>
        `,
        `
        .dm-grid {
          display: grid; grid-template-columns: 348px 104px 360px; align-items: stretch;
        }
        .dm-left { display: flex; flex-direction: column; justify-content: space-between; gap: 10px; }
        .fact-card, .corr-card, .r-card {
          border: 1px solid #22262E; background: #12151B; border-radius: 10px; padding: 11px 14px;
        }
        .fact-card { display: flex; flex-direction: column; gap: 8px; }
        .card-cap { font-size: 9.5px; font-weight: 700; color: #C97A46; }
        .f-lbl { font-size: 8.5px; color: #8A919E; margin-bottom: 2px; }
        .f-val { font-size: 15px; font-weight: 600; color: #F3F2EE; line-height: 1.25; }
        .f-val-sm { font-size: 12px; font-weight: 500; color: #F3F2EE; line-height: 1.25; }
        .val-coral { color: #F87171; font-weight: 700; }
        .field-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .corr-card { padding: 10px 14px; }
        .corr-ghost { opacity: 0.2; }
        .corr-title { font-size: 15px; font-weight: 600; color: #F3F2EE; margin-top: 3px; }
        .corr-sub { font-size: 11.5px; color: #8A919E; margin-top: 2px; }
        .lit-cobalt { border-color: #6B8CFF; background: #111828; }
        .lit-copper { border-color: #C97A46; background: #1B1411; }
        .lit-emerald { border-color: #4ADE80; background: #101C15; }
        .dm-mid {
          position: relative;
        }
        .mid-arrow-svg {
          position: absolute; left: 0; bottom: 44px; display: block;
        }
        .mid-lbl {
          position: absolute; left: 0; right: 0; bottom: 84px;
          font-size: 12px; line-height: 1.25; color: #8A919E; text-align: center;
        }
        .dm-right { display: flex; flex-direction: column; justify-content: space-between; gap: 9px; }
        .chip-row { display: flex; align-items: center; gap: 6px; margin: 7px 0 6px; min-height: 26px; }
        .e-chip {
          border: 1px solid #22262E; background: #0D0F14; border-radius: 6px;
          padding: 4px 8px; font-size: 11.5px; font-weight: 600; color: #F3F2EE;
        }
        .e-chip.chip-copper { border-color: #C97A46; background: #1B1411; }
        .e-chip.bad-chip {
          text-decoration: line-through; opacity: 0.42; color: #8A919E; font-weight: 400;
        }
        .r-sub { font-size: 11.5px; color: #8A919E; }
        .graph-row {
          display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 8px;
        }
        .g-node {
          border: 1px solid #22262E; background: #0D0F14; border-radius: 999px;
          padding: 5px 12px; font-size: 13px; font-weight: 600; color: #F3F2EE;
        }
        .g-node.node-cobalt { border-color: #6B8CFF; background: #111828; }
        .g-line { flex: 1; height: 2px; background: #22262E; }
        .g-line.line-cobalt { background: #6B8CFF; }
        .d-line { font-size: 13.5px; font-weight: 500; color: #F3F2EE; margin-top: 6px; }
        `
      );
    },
  },

  // 9. Anatomy of a Personal AI Agent: Failure Chain
  {
    filename: 'failure-chain-animated.png',
    keyframes: 5,
    frameDelayMs: 1450,
    renderHtml: (step) => {
      const pills = [
        'COMPONENT DOWN',
        'PREFETCH STILL WAITING',
        'BOUNDED WAIT EXPIRES',
        'RESULT DROPPED',
        'NOTHING REMEMBERED',
      ];
      const boxes = [
        { num: '01', text: 'Component failed to start' },
        { num: '02', text: "Prefetch waited on last turn's write" },
        { num: '03', text: 'Bounded wait expired' },
        { num: '04', text: 'Result dropped, logged at a low level' },
      ];
      const allLit = step === 4;

      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">EACH STEP REASONABLE, THE RESULT SILENT</span>
          <span class="mono step-pill">${pills[step]}</span>
        </div>

        <div class="chain-wrap">
          <div class="chain-row">
            ${boxes
              .map((b, idx) => {
                const isActive = step === idx || allLit;
                const isPast = !allLit && step > idx;
                const cls = isActive ? 'lit-coral' : isPast ? 'past-coral' : '';
                return `
                ${idx > 0 ? '<div class="c-arrow">-&gt;</div>' : ''}
                <div class="c-box ${cls}">
                  <div class="mono c-num">${b.num}</div>
                  <div class="c-text">${b.text}</div>
                </div>`;
              })
              .join('')}
          </div>

          <div class="result-strip ${allLit ? 'lit-coral' : ''}">
            <div class="res-main">answers in 40 ms - no errors - remembers nothing</div>
            ${
              allLit
                ? '<div class="mono alarm-badge">SMOKE ALARM, NO BATTERY</div>'
                : '<div class="mono status-idle">RETURNED TO USER</div>'
            }
          </div>
        </div>

        <div class="footer mono">
          <span>EVERY WAIT ON LATE STATE NEEDS A VISIBLE FAILURE</span>
          <span>STEP ${step + 1} / 5</span>
        </div>
        `,
        `
        .chain-wrap { display: flex; flex-direction: column; gap: 18px; }
        .chain-row {
          display: grid; grid-template-columns: 1fr 24px 1fr 24px 1fr 24px 1fr;
          align-items: center; gap: 6px;
        }
        .c-box {
          border: 1px solid #22262E; background: #12151B; border-radius: 10px;
          padding: 15px 13px; min-height: 156px;
          display: flex; flex-direction: column; justify-content: space-between;
        }
        .c-box.lit-coral { border-color: #F87171; background: #1E1315; }
        .c-box.past-coral { border-color: #6B363B; background: #161114; opacity: 0.78; }
        .c-num { font-size: 11px; font-weight: 700; color: #8A919E; }
        .c-box.lit-coral .c-num, .c-box.past-coral .c-num { color: #F87171; }
        .c-text { font-size: 15px; font-weight: 600; color: #F3F2EE; line-height: 1.3; }
        .c-arrow {
          text-align: center; color: #8A919E;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 15px; font-weight: 700;
        }
        .result-strip {
          border: 1px solid #22262E; background: #12151B; border-radius: 10px;
          padding: 15px 18px; display: flex; align-items: center; justify-content: space-between; gap: 14px;
        }
        .result-strip.lit-coral { border-color: #F87171; background: #1E1315; }
        .res-main { font-size: 15px; font-weight: 600; color: #F3F2EE; }
        .status-idle {
          font-size: 10px; color: #8A919E; border: 1px solid #22262E;
          background: #0D0F14; padding: 5px 10px; border-radius: 6px; flex-shrink: 0;
        }
        .alarm-badge {
          font-size: 10.5px; font-weight: 700; color: #F87171;
          border: 1px solid #F87171; background: #0D0F14;
          padding: 6px 12px; border-radius: 6px; flex-shrink: 0;
        }
        `
      );
    },
  },

  // 10. Anatomy of a Personal AI Agent: Context Budget Before & After
  {
    filename: 'context-budget-animated.png',
    keyframes: 4,
    frameDelayMs: 1450,
    renderHtml: (step) => {
      const pills = [
        'UNBOUNDED',
        'THE BLOCK GROWS',
        'HARD CEILING',
        'WHAT ARRIVES NOW',
      ];
      const capVisible = step >= 2;
      const beforeCut = step >= 2;
      const afterVisible = step === 3;

      return wrapSceneHtml(
        `
        <div class="header">
          <span class="mono eyebrow">TOKENS PER TURN - BEFORE AND AFTER THE CAP</span>
          <span class="mono step-pill">${pills[step]}</span>
        </div>

        <div class="budget-wrap">
          <div class="axis-row mono">
            <span class="tick t-0">0</span>
            <span class="tick t-1000">1,000</span>
            <span class="tick t-3500">3,500</span>
          </div>

          <div class="chart-area">
            ${
              capVisible
                ? `<div class="cap-line">
                     <span class="mono cap-tag">hard cap</span>
                   </div>`
                : ''
            }

            <div class="bar-group">
              <div class="g-head">
                <div class="g-left">
                  <span class="mono g-lbl">BEFORE</span>
                  ${step === 1 ? '<span class="cap-note">for a four character message</span>' : ''}
                </div>
                <span class="mono g-val">12,399 CHARS - 3,444 TOKENS</span>
              </div>
              <div class="track">
                ${
                  beforeCut
                    ? `<div class="bar-fill coral" style="width:28.57%"></div>
                       <div class="bar-dropped">
                         <span class="cut-badge">cut</span>
                         <div class="bar-text bar-text-cut">about 50 near duplicate facts, most of them plumbing</div>
                       </div>`
                    : `<div class="bar-fill coral ${step === 1 ? 'hatched' : ''}" style="width:98.4%"></div>
                       <div class="bar-text">about 50 near duplicate facts, most of them plumbing</div>`
                }
              </div>
            </div>

            <div class="bar-group ${afterVisible ? '' : 'group-dim'}">
              <div class="g-head">
                <span class="mono g-lbl">AFTER</span>
                <span class="mono g-val">${afterVisible ? '1,046 tokens - 3,764 chars' : 'pending cap'}</span>
              </div>
              <div class="track">
                ${
                  afterVisible
                    ? `<div class="bar-fill emerald" style="width:30%"></div>
                       <div class="bar-text bar-text-after">identity and active projects</div>`
                    : `<div class="bar-text muted-lbl">awaiting hard cap</div>`
                }
              </div>
            </div>
          </div>
        </div>

        <div class="footer mono">
          <span>A BLOCK WITHOUT A BUDGET IS A SYSTEM WHERE THE LOUDEST FACT WINS</span>
          <span>STEP ${step + 1} / 4</span>
        </div>
        `,
        `
        .budget-wrap { display: flex; flex-direction: column; gap: 8px; }
        .axis-row {
          position: relative; height: 18px; font-size: 10px; color: #8A919E;
          border-bottom: 1px solid #22262E;
        }
        .tick { position: absolute; bottom: 4px; }
        .t-0 { left: 0; }
        .t-1000 { left: 28.57%; transform: translateX(-50%); }
        .t-3500 { right: 0; }
        .chart-area {
          position: relative; display: flex; flex-direction: column; gap: 22px;
          padding-top: 24px; padding-bottom: 8px;
        }
        .cap-line {
          position: absolute; left: 28.57%; top: 0; bottom: 0;
          border-left: 2px dashed #C97A46; z-index: 3;
        }
        .cap-tag {
          position: absolute; top: 0; left: 30px;
          font-size: 9.5px; font-weight: 700; color: #C97A46;
          background: #1B1411; border: 1px solid #C97A46;
          padding: 2px 7px; border-radius: 4px; white-space: nowrap;
        }
        .bar-group { display: flex; flex-direction: column; gap: 8px; }
        .group-dim { opacity: 0.35; }
        .g-head { display: flex; justify-content: space-between; align-items: baseline; }
        .g-left { display: flex; align-items: baseline; gap: 12px; }
        .g-lbl { font-size: 11px; font-weight: 700; color: #F3F2EE; }
        .cap-note { font-size: 12px; color: #F87171; font-weight: 500; }
        .g-val { font-size: 10.5px; color: #8A919E; }
        .track {
          position: relative; height: 54px; border-radius: 8px;
          border: 1px solid #22262E; background: #0D0F14; overflow: hidden;
          display: flex; align-items: center; padding: 0 14px;
        }
        .bar-fill {
          position: absolute; left: 0; top: 0; bottom: 0;
        }
        .bar-fill.coral {
          background: #2A1618; border-right: 2px solid #F87171;
        }
        .bar-fill.coral.hatched {
          background-image: repeating-linear-gradient(
            -45deg,
            rgba(248, 113, 113, 0.22),
            rgba(248, 113, 113, 0.22) 8px,
            rgba(13, 15, 20, 0.45) 8px,
            rgba(13, 15, 20, 0.45) 16px
          );
        }
        .bar-dropped {
          position: absolute; left: 28.57%; width: calc(98.4% - 28.57%); top: 0; bottom: 0;
          background: rgba(248, 113, 113, 0.22);
          border: 1.5px dashed #F87171;
          border-radius: 0 6px 6px 0;
          display: flex; align-items: center; gap: 10px;
          padding: 0 14px 0 30px; z-index: 2;
        }
        .cut-badge {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em;
          color: #F87171; border: 1px solid rgba(248, 113, 113, 0.55);
          background: rgba(13, 15, 20, 0.78);
          padding: 2px 7px; border-radius: 4px; flex-shrink: 0;
        }
        .bar-fill.emerald {
          background: #102418; border-right: 2px solid #4ADE80;
        }
        .bar-text {
          position: relative; z-index: 2; font-size: 13px; font-weight: 600; color: #F3F2EE;
        }
        .bar-text-cut {
          margin-left: 0;
          color: #8A919E;
          font-weight: 500;
          white-space: nowrap;
        }
        .bar-text-after {
          margin-left: calc(30% + 18px);
          font-size: 12px;
        }
        .muted-lbl { color: #8A919E; font-weight: 400; }
        `
      );
    },
  },
];

async function launchBrowser() {
  const pwExec = chromium.executablePath();
  if (pwExec && fs.existsSync(pwExec)) {
    return chromium.launch({ headless: true });
  }
  const chromeApp = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (fs.existsSync(chromeApp)) {
    return chromium.launch({
      executablePath: chromeApp,
      headless: true,
      args: ['--headless=new'],
    });
  }
  return chromium.launch({ channel: 'chrome', headless: true });
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await launchBrowser();
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
  });

  try {
    for (const scene of SCENES) {
      const frames = [];
      const delays = [];
      for (let step = 0; step < scene.keyframes; step++) {
        await page.setContent(scene.renderHtml(step), { waitUntil: 'load' });
        const buf = await page.screenshot({ type: 'png' });
        frames.push(buf);
        delays.push(scene.frameDelayMs);
      }

      const apngBuf = packApng(frames, delays, { width: WIDTH, height: HEIGHT });
      const outPath = path.join(OUT_DIR, scene.filename);
      fs.writeFileSync(outPath, apngBuf);
      console.log(
        `Generated ${scene.filename} (${scene.keyframes} frames, ${(apngBuf.length / 1024).toFixed(1)} KB)`
      );
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
