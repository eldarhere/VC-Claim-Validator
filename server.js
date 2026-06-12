require('dotenv').config();
const express   = require('express');
const Anthropic  = require('@anthropic-ai/sdk');
const path      = require('path');

const MODEL = 'claude-sonnet-4-6';

const app    = express();
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/analyze', async (req, res) => {
  const { text } = req.body;
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Missing or empty text field.' });
  }

  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 4096,
      messages: [{ role: 'user', content: buildPrompt(text) }]
    });

    const responseText = message.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('');

    res.json({ response: responseText });
  } catch (err) {
    console.error('Anthropic API error:', err.message);
    res.status(err.status || 500).json({
      error: err.message || 'Analysis failed. Check your API key and try again.'
    });
  }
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

## Executive Snapshot

**Evidence Quality:** [one concise sentence summarizing the overall quality of evidence in this deck]
**Strongest Signal:** [one concise sentence naming the single most compelling thing in the deck]
**Biggest Risk:** [one concise sentence naming the single most serious risk or concern]
**Critical Question:** [one concise sentence — the one question you would ask the CEO right now]
**First Thing To Verify:** [one concise sentence — the single highest-priority item to verify before the next step]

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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`VC Claim Validator running at http://localhost:${PORT}`);
});
