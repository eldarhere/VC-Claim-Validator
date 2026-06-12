// ── PDF.js worker ──────────────────────────────────────────
pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

const MAX_CHARS = 12000;

// ── Element references ─────────────────────────────────────
const uploadArea     = document.getElementById('upload-area');
const pdfInput       = document.getElementById('pdf-input');
const fileNameEl     = document.getElementById('file-name');
const extractStatus  = document.getElementById('extract-status');
const textPreviewBox = document.getElementById('text-preview-box');
const textPreview    = document.getElementById('text-preview');
const generateBtn    = document.getElementById('generate-btn');

const step2          = document.getElementById('step-2');
const step3          = document.getElementById('step-3');
const resultsSection = document.getElementById('results-section');

const promptOutput   = document.getElementById('prompt-output');
const copyBtn        = document.getElementById('copy-btn');
const copyConfirm    = document.getElementById('copy-confirm');
const goToStep3Btn   = document.getElementById('go-to-step3-btn');

const responseInput  = document.getElementById('response-input');
const displayBtn     = document.getElementById('display-btn');
const resultsContent = document.getElementById('results-content');
const startOverBtn   = document.getElementById('start-over-btn');

// ── App state ──────────────────────────────────────────────
let extractedText = '';
let wasTrimmed    = false;

// ══════════════════════════════════════════════════════════
// STEP 1 — Upload & extract
// ══════════════════════════════════════════════════════════

uploadArea.addEventListener('click', () => pdfInput.click());

uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
  uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file && file.type === 'application/pdf') {
    handleFile(file);
  } else {
    showStatus('Please drop a PDF file.', 'error');
  }
});

pdfInput.addEventListener('change', () => {
  if (pdfInput.files[0]) handleFile(pdfInput.files[0]);
});

function handleFile(file) {
  fileNameEl.textContent = '📄 ' + file.name;
  fileNameEl.classList.remove('hidden');
  showStatus('Extracting text, please wait...', 'normal');
  generateBtn.classList.add('hidden');
  textPreviewBox.classList.add('hidden');

  const reader = new FileReader();
  reader.onload = (e) => extractTextFromPDF(e.target.result);
  reader.readAsArrayBuffer(file);
}

async function extractTextFromPDF(arrayBuffer) {
  try {
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page    = await pdf.getPage(i);
      const content = await page.getTextContent();
      fullText += content.items.map(item => item.str).join(' ') + '\n';
    }

    fullText = fullText.trim();

    if (!fullText) {
      showStatus('No text found. This PDF may be image-based and cannot be read.', 'error');
      return;
    }

    if (fullText.length > MAX_CHARS) {
      extractedText = fullText.slice(0, MAX_CHARS);
      wasTrimmed = true;
    } else {
      extractedText = fullText;
      wasTrimmed = false;
    }

    const trimNote = wasTrimmed ? ' (deck trimmed — note will appear in report)' : '';
    showStatus(`Done — ${extractedText.length.toLocaleString()} characters extracted.${trimNote}`, 'normal');

    textPreview.textContent = extractedText.slice(0, 500) + (extractedText.length > 500 ? '...' : '');
    textPreviewBox.classList.remove('hidden');
    generateBtn.classList.remove('hidden');

  } catch (err) {
    showStatus('Could not read this PDF. Try a different file.', 'error');
    console.error(err);
  }
}

// ══════════════════════════════════════════════════════════
// STEP 2 — Generate & copy prompt
// ══════════════════════════════════════════════════════════

generateBtn.addEventListener('click', () => {
  promptOutput.value = buildPrompt(extractedText);
  step2.classList.remove('hidden');
  step2.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

function buildPrompt(text) {
  return `You are a VC analyst assistant. Analyze the pitch deck text below and return a structured investment analysis report.

IMPORTANT RULES:
- Do NOT recommend whether to invest.
- Do NOT give a final investment recommendation or investment score.
- Focus only on identifying and evaluating claims, risks, and signals.
- Follow the EXACT markdown format below. Do not add, rename, or remove any sections or fields.
- All rating fields must use exactly: High, Medium, or Low.
- Evidence strength fields must use exactly: Strong, Medium, or Weak.

Return your response in this EXACT format:

## Company Summary

[2–3 sentences: what the company does, the problem it solves, and its current stage or traction.]

---

## Scorecard

**Evidence Quality:** [High / Medium / Low] — [one sentence explanation]
**Market Validation:** [High / Medium / Low] — [one sentence explanation]
**Business Model Clarity:** [High / Medium / Low] — [one sentence explanation]
**Go-To-Market Confidence:** [High / Medium / Low] — [one sentence explanation]
**Team Evidence:** [High / Medium / Low] — [one sentence explanation]

---

## Overall Evidence Quality

[High / Medium / Low] — [one sentence overall assessment of the deck's evidence quality]

---

## Positive Signals

- [Signal title] — [one sentence explanation of why this is a positive signal]
- [Signal title] — [one sentence explanation]
- [Signal title] — [one sentence explanation]

---

## Red Flags

- **[Flag title]:** [Brief explanation] — Type: [Unsupported claim / Missing evidence / Unrealistic projection / Missing source / Placeholder text]
- **[Flag title]:** [Brief explanation] — Type: [...]

[If no red flags exist, write exactly: No significant red flags detected.]

---

## Verification Queue

1. **[What to verify]**
   **Priority:** [High / Medium / Low]
   **Why it matters:** [one sentence]
   **Related claim:** [claim title]

2. **[What to verify]**
   **Priority:** [High / Medium / Low]
   **Why it matters:** [one sentence]
   **Related claim:** [claim title]

[List 3–5 items]

---

## Bull Case

- [Top reason this company could succeed — one sentence]
- [Second reason — one sentence]
- [Third reason — one sentence]

---

## Bear Case

- [Top reason this company could fail — one sentence]
- [Second reason — one sentence]
- [Third reason — one sentence]

---

## Key Claims

### Claim 1: [Short descriptive title]

**Claim type:** [Market Size / Traction / Team / Technology / Business Model / Competition / Financial Projections]
**The Claim:** [Quote or close paraphrase from the deck]
**Evidence strength:** [Strong / Medium / Weak]
**Risk level:** [High / Medium / Low]
**Verification Priority:** [High / Medium / Low]
**Critical Dependency:** [High / Medium / Low]
**Why this matters to a VC:** [1–2 sentences]
**What's uncertain or risky:** [1–2 sentences]

**Verification questions:**
1. [Question]
2. [Question]
3. [Question]

---

[Repeat the Claim block for each of the 3–5 most important claims. Every claim must include all fields listed above.]

---

## Analyst Notes

[One short paragraph of overall context or framing for the analyst.]

---

Here is the pitch deck text:

===
${text}
===`;
}

copyBtn.addEventListener('click', () => {
  navigator.clipboard.writeText(promptOutput.value)
    .then(showCopied)
    .catch(() => {
      promptOutput.select();
      document.execCommand('copy');
      showCopied();
    });
});

function showCopied() {
  copyConfirm.classList.remove('hidden');
  setTimeout(() => copyConfirm.classList.add('hidden'), 2500);
}

goToStep3Btn.addEventListener('click', () => {
  step3.classList.remove('hidden');
  step3.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ══════════════════════════════════════════════════════════
// STEP 3 — Paste & render
// ══════════════════════════════════════════════════════════

displayBtn.addEventListener('click', () => {
  const raw = responseInput.value.trim();
  if (!raw) {
    alert("Please paste Claude's response before clicking Display Analysis.");
    return;
  }
  renderResults(raw);
  resultsSection.classList.remove('hidden');
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ══════════════════════════════════════════════════════════
// PARSING
// ══════════════════════════════════════════════════════════

function parseResponse(raw) {
  const data = {
    summary:           '',
    scorecard:         {},
    evidenceQuality:   '',
    evidenceQualityNote: '',
    positiveSignals:   [],
    redFlags:          [],
    verificationQueue: [],
    bullCase:          [],
    bearCase:          [],
    claims:            [],
    analystNotes:      ''
  };

  // Company Summary
  data.summary = getSection(raw, 'Company Summary');

  // Scorecard — 5 High/Medium/Low fields
  const scorecardText = getSection(raw, 'Scorecard');
  const scorecardFields = [
    'Evidence Quality', 'Market Validation', 'Business Model Clarity',
    'Go-To-Market Confidence', 'Team Evidence'
  ];
  scorecardFields.forEach(field => {
    const esc = escapeRegex(field);
    const m = scorecardText.match(
      new RegExp(`\\*\\*${esc}:\\*\\*\\s*(High|Medium|Low)\\s*[—\\-–]?\\s*(.*)`, 'i')
    );
    if (m) data.scorecard[field] = { level: m[1], note: m[2].trim() };
  });

  // Overall Evidence Quality
  const qualText = getSection(raw, 'Overall Evidence Quality');
  const qualMatch = qualText.match(/^(High|Medium|Low)\s*[—\-–]\s*(.+)/im);
  if (qualMatch) {
    data.evidenceQuality     = qualMatch[1];
    data.evidenceQualityNote = qualMatch[2].trim();
  } else {
    const simple = qualText.match(/\b(High|Medium|Low)\b/i);
    if (simple) data.evidenceQuality = simple[1];
  }

  // Positive Signals — bullet list
  const signalsText = getSection(raw, 'Positive Signals');
  data.positiveSignals = parseBulletList(signalsText);

  // Red Flags — bullet list
  const flagsText = getSection(raw, 'Red Flags');
  if (!/no significant red flags/i.test(flagsText)) {
    data.redFlags = parseBulletList(flagsText);
  }

  // Verification Queue — numbered list with sub-fields
  const queueText = getSection(raw, 'Verification Queue');
  data.verificationQueue = parseVerificationQueue(queueText);

  // Bull Case
  data.bullCase = parseBulletList(getSection(raw, 'Bull Case'));

  // Bear Case
  data.bearCase = parseBulletList(getSection(raw, 'Bear Case'));

  // Key Claims
  raw.split(/(?=###\s*Claim\s*\d+\s*:)/i).forEach(block => {
    if (!/###\s*Claim\s*\d+\s*:/i.test(block)) return;
    const claim = parseClaim(block);
    if (claim.title) data.claims.push(claim);
  });

  // Analyst Notes
  data.analystNotes = getSection(raw, 'Analyst Notes');

  return data;
}

// Returns text content between a ## Heading and the next ##
function getSection(text, heading) {
  const esc = escapeRegex(heading);
  const re  = new RegExp(`##\\s*${esc}\\s*\\n([\\s\\S]*?)(?=\\n\\s*##|$)`, 'i');
  const m   = text.match(re);
  if (!m) return '';
  return m[1].split('\n').filter(l => !/^-{3,}$/.test(l.trim())).join('\n').trim();
}

// Simple bullet list: lines starting with -
function parseBulletList(text) {
  return text.split('\n')
    .filter(l => l.trim().startsWith('-'))
    .map(l => l.replace(/^-\s*/, '').trim())
    .filter(Boolean);
}

// Verification queue: numbered items with bold sub-fields
function parseVerificationQueue(text) {
  const items = [];
  const blocks = text.split(/(?=\d+\.\s*\*\*)/);
  blocks.forEach(block => {
    if (!block.trim() || !/^\d+\./.test(block.trim())) return;
    const titleM    = block.match(/\*\*(.+?)\*\*/);
    const priorityM = block.match(/\*\*Priority:\*\*\s*(High|Medium|Low)/i);
    const whyM      = block.match(/\*\*Why it matters:\*\*\s*(.+)/i);
    const relatedM  = block.match(/\*\*Related claim:\*\*\s*(.+)/i);
    const title = titleM ? titleM[1].trim() : '';
    if (!title) return;
    items.push({
      title,
      priority: priorityM ? priorityM[1].trim() : '',
      why:      whyM      ? whyM[1].trim()      : '',
      related:  relatedM  ? relatedM[1].trim()   : ''
    });
  });
  return items;
}

function parseClaim(block) {
  const claim = {
    title: '', type: '', text: '',
    evidenceStrength: '', riskLevel: '', verificationPriority: '',
    criticalDependency: '', whyMatters: '', whatUncertain: '',
    questions: []
  };

  const titleM = block.match(/###\s*Claim\s*\d+\s*:\s*(.+)/i);
  if (titleM) claim.title = titleM[1].trim();

  claim.type                = extractField(block, 'Claim type');
  claim.text                = extractField(block, 'The Claim');
  claim.evidenceStrength    = extractField(block, 'Evidence strength');
  claim.riskLevel           = extractField(block, 'Risk level');
  claim.verificationPriority= extractField(block, 'Verification Priority');
  claim.criticalDependency  = extractField(block, 'Critical Dependency');
  claim.whyMatters          = extractField(block, 'Why this matters to a VC');
  claim.whatUncertain       = extractField(block, "What's uncertain or risky");

  const qMatch = block.match(/\*\*Verification questions:\*\*\s*\n([\s\S]*?)(?=\n\*\*|\n###|\n---|$)/);
  if (qMatch) {
    claim.questions = qMatch[1].trim().split('\n')
      .filter(l => /^\d+\./.test(l.trim()))
      .map(l => l.replace(/^\d+\.\s*/, '').trim())
      .filter(Boolean);
  }

  return claim;
}

function extractField(block, fieldName) {
  const esc = escapeRegex(fieldName);
  const m   = block.match(new RegExp(`\\*\\*${esc}:\\*\\*\\s*([^\\n]+)`, 'i'));
  return m ? m[1].trim() : '';
}

// ══════════════════════════════════════════════════════════
// RENDERING
// ══════════════════════════════════════════════════════════

function renderResults(raw) {
  const data = parseResponse(raw);
  const hasContent = data.summary || data.claims.length > 0 || data.bullCase.length > 0;

  let html = '';
  if (wasTrimmed) html += trimWarningHTML();

  if (!hasContent) {
    html += marked.parse(raw);
    resultsContent.innerHTML = html;
    return;
  }

  // Sections rendered in the user-specified order
  if (data.summary)                              html += buildCompanySummary(data.summary);
  if (Object.keys(data.scorecard).length)        html += buildScorecard(data.scorecard);
  if (data.evidenceQuality)                      html += buildOverallQuality(data.evidenceQuality, data.evidenceQualityNote);
  if (data.positiveSignals.length)               html += buildPositiveSignals(data.positiveSignals);
  if (data.redFlags.length)                      html += buildRedFlags(data.redFlags);
  if (data.verificationQueue.length)             html += buildVerificationQueue(data.verificationQueue);
  if (data.bullCase.length || data.bearCase.length) html += buildBullBearCase(data.bullCase, data.bearCase);
  if (data.claims.length)                        html += buildClaims(data.claims);
  if (data.analystNotes)                         html += buildAnalystNotes(data.analystNotes);

  resultsContent.innerHTML = html;
}

// 1 — Company Summary
function buildCompanySummary(summary) {
  return `
    <div class="report-card">
      <div class="section-heading">Company Summary</div>
      <p class="summary-text">${esc(summary)}</p>
    </div>`;
}

// 2 — Scorecard (High / Medium / Low)
function buildScorecard(scorecard) {
  const fields = [
    'Evidence Quality', 'Market Validation', 'Business Model Clarity',
    'Go-To-Market Confidence', 'Team Evidence'
  ];
  const rows = fields.map(field => {
    const entry = scorecard[field];
    if (!entry) return '';
    const cls = levelClass(entry.level);
    return `
      <div class="scorecard-row">
        <span class="scorecard-label">${esc(field)}</span>
        <span class="badge ${cls} scorecard-badge">${esc(entry.level)}</span>
        <span class="scorecard-note">${esc(entry.note)}</span>
      </div>`;
  }).join('');

  if (!rows.trim()) return '';
  return `
    <div class="report-card">
      <div class="section-heading">Scorecard</div>
      ${rows}
    </div>`;
}

// 3 — Overall Evidence Quality
function buildOverallQuality(level, note) {
  const cls = 'q-' + level.toLowerCase();
  return `
    <div class="report-card">
      <div class="section-heading">Overall Evidence Quality</div>
      <div class="quality-display">
        <span class="quality-level ${cls}">${esc(level)}</span>
        <span class="quality-note">${esc(note)}</span>
      </div>
    </div>`;
}

// 4 — Positive Signals
function buildPositiveSignals(signals) {
  const items = signals.map(s => {
    const formatted = s.replace(/^(.+?)\s*[—\-–]\s*(.+)$/, '<strong>$1</strong> — $2');
    return `
      <div class="signal-item">
        <span class="signal-icon">✓</span>
        <span class="signal-text">${formatted}</span>
      </div>`;
  }).join('');

  return `
    <div class="report-card signals-card">
      <div class="section-heading">Positive Signals
        <span class="section-count">${signals.length}</span>
      </div>
      ${items}
    </div>`;
}

// 5 — Red Flags
function buildRedFlags(flags) {
  const items = flags.map(f => {
    const formatted = f.replace(/^\*\*(.+?)\*\*:/, '<strong>$1:</strong>');
    return `
      <div class="red-flag-item">
        <span class="flag-icon">⚠</span>
        <span class="flag-text">${formatted}</span>
      </div>`;
  }).join('');

  return `
    <div class="report-card flags-card">
      <div class="section-heading">Red Flags
        <span class="section-count">${flags.length} found</span>
      </div>
      ${items}
    </div>`;
}

// 6 — Verification Queue
function buildVerificationQueue(queue) {
  const items = queue.map(item => {
    const priClass = levelClass(item.priority);
    return `
      <div class="queue-item">
        <div class="queue-item-title">
          <span class="badge ${priClass}">${esc(item.priority) || '—'}</span>
          <span class="queue-title-text">${esc(item.title)}</span>
        </div>
        <div class="queue-meta">
          ${item.why     ? `<div class="queue-meta-item"><span class="queue-meta-label">Why it matters</span><span class="queue-meta-value">${esc(item.why)}</span></div>` : ''}
          ${item.related ? `<div class="queue-meta-item"><span class="queue-meta-label">Related claim</span><span class="queue-meta-value">${esc(item.related)}</span></div>` : ''}
        </div>
      </div>`;
  }).join('');

  return `
    <div class="report-card">
      <div class="section-heading">Verification Queue
        <span class="section-count">${queue.length} items</span>
      </div>
      ${items}
    </div>`;
}

// 7 — Bull Case / Bear Case
function buildBullBearCase(bullCase, bearCase) {
  const bullItems = bullCase.map(b => `
    <div class="bull-bear-item">
      <span class="bull-icon">▲</span>
      <span class="bull-bear-text">${esc(b)}</span>
    </div>`).join('');

  const bearItems = bearCase.map(b => `
    <div class="bull-bear-item">
      <span class="bear-icon">▼</span>
      <span class="bull-bear-text">${esc(b)}</span>
    </div>`).join('');

  return `
    <div class="bull-bear-grid">
      <div class="bull-card">
        <div class="bull-bear-heading">Bull Case</div>
        ${bullItems || '<p class="queue-meta-value">No bull case identified.</p>'}
      </div>
      <div class="bear-card">
        <div class="bull-bear-heading">Bear Case</div>
        ${bearItems || '<p class="queue-meta-value">No bear case identified.</p>'}
      </div>
    </div>`;
}

// 8 — Key Claims (collapsed cards)
function buildClaims(claims) {
  const cards = claims.map((claim, i) => {
    const num    = String(i + 1).padStart(2, '0');
    const evCls  = evidenceBadgeClass(claim.evidenceStrength);
    const rkCls  = levelClass(claim.riskLevel);
    const prCls  = levelClass(claim.verificationPriority);
    const cdCls  = levelClass(claim.criticalDependency);

    const questions = claim.questions.length
      ? `<ol class="verification-questions">${claim.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ol>`
      : '';

    return `
      <details class="claim-card">
        <summary>
          <div class="claim-summary-top">
            <div class="claim-meta-left">
              <span class="claim-num">${num}</span>
              <span class="claim-title">${esc(claim.title)}</span>
              ${claim.type ? `<span class="claim-type-pill">${esc(claim.type)}</span>` : ''}
            </div>
            <span class="claim-toggle"></span>
          </div>
          <div class="claim-badges">
            ${claim.evidenceStrength     ? `<span class="badge ${evCls}">Evidence: ${esc(claim.evidenceStrength)}</span>`          : ''}
            ${claim.riskLevel            ? `<span class="badge ${rkCls}">Risk: ${esc(claim.riskLevel)}</span>`                    : ''}
            ${claim.verificationPriority ? `<span class="badge ${prCls}">Priority: ${esc(claim.verificationPriority)}</span>`     : ''}
            ${claim.criticalDependency   ? `<span class="badge ${cdCls}">Dependency: ${esc(claim.criticalDependency)}</span>`     : ''}
          </div>
          ${claim.text ? `<p class="claim-quote">${esc(claim.text)}</p>` : ''}
        </summary>
        <div class="claim-body">
          ${claim.whyMatters    ? `<div><div class="claim-detail-label">Why this matters to a VC</div><p class="claim-detail-text">${esc(claim.whyMatters)}</p></div>` : ''}
          ${claim.whatUncertain ? `<div><div class="claim-detail-label">What's uncertain or risky</div><p class="claim-detail-text">${esc(claim.whatUncertain)}</p></div>` : ''}
          ${questions           ? `<div><div class="claim-detail-label">Verification Questions</div>${questions}</div>` : ''}
        </div>
      </details>`;
  }).join('');

  return `
    <div class="claims-section">
      <div class="section-heading">Key Claims Analysis
        <span class="section-count">${claims.length} claim${claims.length !== 1 ? 's' : ''}</span>
      </div>
      ${cards}
    </div>`;
}

// 9 — Analyst Notes
function buildAnalystNotes(notes) {
  return `
    <div class="report-card analyst-notes-section">
      <div class="section-heading">Analyst Notes</div>
      <p>${esc(notes)}</p>
    </div>`;
}

// ══════════════════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════════════════

// Badge class for High / Medium / Low (High = bad = red for risk; good = green for other contexts)
// For risk/priority/dependency: High=red, Medium=amber, Low=green
function levelClass(value) {
  const v = (value || '').toLowerCase().trim();
  if (v === 'high')   return 'badge-red';
  if (v === 'medium') return 'badge-amber';
  if (v === 'low')    return 'badge-green';
  return 'badge-neutral';
}

// Badge class for Evidence Strength (Strong=green, Medium=amber, Weak=red)
function evidenceBadgeClass(value) {
  const v = (value || '').toLowerCase().trim();
  if (v === 'strong') return 'badge-green';
  if (v === 'medium') return 'badge-amber';
  if (v === 'weak')   return 'badge-red';
  return 'badge-neutral';
}

// Escapes HTML characters to prevent injection when using innerHTML
function esc(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function trimWarningHTML() {
  return `<div class="trim-warning">
    <strong>Note:</strong> This analysis is based on the first 12,000 characters of the pitch deck only.
    Claims from later slides may not be reflected in the results below.
  </div>`;
}

function showStatus(message, type) {
  extractStatus.textContent = message;
  extractStatus.classList.remove('hidden');
  extractStatus.style.color = type === 'error' ? '#f43f5e' : '#10b981';
}

// ══════════════════════════════════════════════════════════
// START OVER
// ══════════════════════════════════════════════════════════

startOverBtn.addEventListener('click', () => {
  extractedText = '';
  wasTrimmed    = false;
  pdfInput.value = '';

  fileNameEl.classList.add('hidden');
  extractStatus.classList.add('hidden');
  textPreviewBox.classList.add('hidden');
  generateBtn.classList.add('hidden');
  step2.classList.add('hidden');
  step3.classList.add('hidden');
  resultsSection.classList.add('hidden');

  promptOutput.value       = '';
  responseInput.value      = '';
  resultsContent.innerHTML = '';

  document.getElementById('step-1').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
