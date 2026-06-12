# VC Claim Validator

A one-click tool for VC analysts to quickly understand a startup pitch deck — identifying the strongest claims, biggest risks, and what must be verified before the first investment meeting.

## What it does

Upload a PDF pitch deck and get a structured analysis in 15–30 seconds:

- **Executive Snapshot** — evidence quality, strongest signal, biggest risk, critical question, and the first thing to verify
- **Scorecard** — High / Medium / Low ratings across evidence quality, market validation, business model, GTM, and team
- **Positive Signals & Red Flags** — quick scan of what stands out
- **Verification Queue** — prioritized list of what to check and why
- **Bull Case / Bear Case** — top reasons this could succeed or fail
- **Key Claims** — collapsible deep-dives on each major claim with verification questions
- **Analyst Notes** — overall framing for the analyst

## Tech stack

- **Frontend:** Vanilla JS, PDF.js (browser-side text extraction), marked.js
- **Backend:** Node.js + Express
- **AI:** Anthropic Claude API (`claude-sonnet-4-6`)

## Setup

### Prerequisites

- [Node.js](https://nodejs.org) (LTS)
- An [Anthropic API key](https://console.anthropic.com)

### Install

```bash
npm install
```

### Configure

Create a `.env` file in the project root:

```
ANTHROPIC_API_KEY=your-api-key-here
```

### Run

```bash
node server.js
```

Open [http://localhost:3000](http://localhost:3000)

## Usage

1. Upload a PDF pitch deck (drag & drop or click to browse)
2. Click **Analyze Deck →**
3. Wait ~15–30 seconds for Claude to process
4. Review the full dashboard

## Cost

Approximately **$0.03 per analysis** using `claude-sonnet-4-6`.  
Change the model by editing the `MODEL` constant at the top of `server.js`.

## Security

The API key is stored server-side in `.env` and never exposed to the browser. The `.gitignore` excludes `.env` and `node_modules/` from version control.
