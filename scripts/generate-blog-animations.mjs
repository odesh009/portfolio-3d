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
