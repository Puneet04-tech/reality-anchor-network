<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Reality Anchor Network (Sovereign Reality Engine)

A demo platform that turns **real-world physical documents** into **verifiable digital anchors** using:

- ⚙️ **camera + sensor fusion** (GPS, light, motion, magnetometer)
- 🧠 **AI OCR + Gemini analysis** (extract contract terms + truth scoring)
- 🛡️ **Privacy-first masking** (auto-detect and redact sensitive fields)
- 🟢 **Hedera Consensus Service (HCS)** for immutable stamp & shared proof

---

## 🎯 Problem Statement

Physical documents are still the backbone of legal, financial, and governmental processes, yet they suffer from several critical weaknesses:

- **Forgery & tampering:** Paper can be copied, altered, or fully fabricated without leaving reliable evidence.
- **Proof of origin & presence:** It is hard to prove when and where a physical document was created or who actually had it.
- **Privacy requirements:** Sensitive fields (IDs, bank details, personal information) frequently need redaction before documents can be shared or published.
- **Digital trust gap:** Even when documents are digitized, there is often no trusted, tamper-evident way to prove that the digital copy exactly matches the physical original.

### The core failures we solve
- **Lack of binding between physical and digital**: A scanned image can be duplicated and re-used without proof that it comes from the same physical item.
- **No built-in proof of location/time**: Traditional scans don’t prove the document was captured at a given time/location.
- **No privacy-first document sharing**: Redacting a scanned document is manual and error-prone.

### Our approach
We build a holistic “reality anchoring” workflow that:
- Captures physical media with **sensor-backed evidence** (GPS, light frequency, motion)
- Computes a **physical fingerprint** (PaperDNA) to make the capture unique
- Uses **AI OCR + masking** to automatically identify and redact sensitive information
- Anchors the result into a **verifiable distributed ledger (Hedera HCS)** so any party can confirm the document’s authenticity

---

## ✅ Solution Overview

This app empowers a user to:

1. **Capture a document** via camera (PaperDNA fingerprinting)
2. **Analyze it with sensors** (GPS, light, motion, device orientation) to prove presence
3. **Use AI to auto-extract contract terms and detect sensitive info**
4. **Mask/redact sensitive regions (Ghost Protocol)** before sharing
5. **Anchor the proof to Hedera HCS** and retrieve a verifiable transaction record

---

## 🚀 Key Features (what makes it stand out)

### 🧬 PaperDNA (Physical Fingerprint)
- Dual-frame capture (ambient + flash) to compute a **surface texture fingerprint**
- Adjustable sensitivity + auto-capture when device is stable
- Capture history + preview thumbnails for quick “best scan” selection
- Optional grid overlay for consistent alignment

### 🔬 Physics Proof (Sensor Fusion Trust)
- GPS + accuracy tracking
- Ambient light validation (grid frequency check)
- Device heading + motion tracking
- Live sparkline trends for sensor stability
- “Ashta Farm” geofence demo (context-based trust)

### 👻 Ghost Protocol (Privacy Masking)
- Auto-detect sensitive regions via AI + OCR
- Manually draw, adjust, and move redaction masks
- Export redacted image with overlays and saved mask layout
- Toggle auto-mask on/off and run smart mask templates

### 🔗 Hedera Anchoring (Immutable Proof)
- Publishes a hashed summary to Hedera Consensus Service
- Generates a transaction sequence + topic for verification
- Built-in mirror-node viewer + decoded payload display
- Export anchors as JSON for audit/court use

### 🧪 Experimental Modules (Built-in)
- **Witness Mesh:** Invite multiple devices to jointly attest to a capture in real-time (live, multi‑peer witness network)
- **Watchdog Guardian:** Real-time sensor tamper detection (motion spikes, light flicker, GPS drift)
- **Temporal Vault:** Encrypt & archive proof snapshots offline with password-protected export/import
- **Truth AI Analyzer:** Heuristic truth scoring on contract language and claims
- **Chain of Custody:** Build and export a tamper-evident custody timeline
- **ZK Proof Sketcher:** Generate and verify simple zero-knowledge proof sketches (statement + secret)
- **Attestation QR Generator:** Encode any proof payload into a shareable QR code (SVG export)
- **Witness Reputation Score:** Quantify how trustworthy each witness peer is based on activity and recency
- **Proof Diff Viewer:** Compare two proof snapshots and highlight differences
- **Anchor Verifier:** Cross-check topic/sequence against Hedera mirror nodes
- **Physical Evidence Timeline:** Chronological, zoomable timeline of anchors + witness attestations

---

## 🔧 Setup & Run (Local Development)

**Prerequisites:** Node.js

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (copy `.env.example` → `.env.local`):
   - `GEMINI_API_KEY` (optional, enables Gemini AI analysis)
   - `HEDERA_ACCOUNT_ID` + `HEDERA_PRIVATE_KEY` (required for real Hedera anchoring)
   - `HEDERA_TOPIC_ID` (your HCS topic ID)

3. Run backend server:
   ```bash
   npm run server
   ```
4. Run frontend:
   ```bash
   npm run dev
   ```

To run both at once:
```bash
npm run dev:all
```

---

## 🧠 How It Works (High-level Flow)

1. **Camera capture** → PaperDNA fingerprint + image
2. **Sensor fusion** → GPS + light + orientation proof
3. **AI extraction** → contract terms + truth score + sensitive regions
4. **Masking** → user / auto redaction of sensitive fields
5. **Anchor** → publish to Hedera HCS + retrieve transaction proof

---

## 🧩 Impact & Use Cases

- **Physical contract digitization** (land deeds, certificates, IDs)
- **Proof-of-presence** + dispute resolution
- **Privacy-preserving compliance** (GDPR, KYC redaction)
- **Supply chain traceability** (physical commodity handoff verified on-chain)

---

## 🛠️ Extending the Project

Want to make it even more powerful? Here are some directions:

- Add a **full “document parser”** to extract structured fields from scans
- Integrate **multi-party signing** (multi-signer verification)
- Build a **mobile-friendly PWA version** with faster scanning UX
- Add **offline caching + sync** for low-connectivity environments

---

## ✅ Notes

- This project is a **demo / prototype** that shows how to combine sensors + AI + blockchain anchoring.
- When running without `GEMINI_API_KEY`, it falls back to demo/mock analysis.
- Hedera anchoring requires a real account + topic (testnet or mainnet).

---

Made for experiments in **Sovereign Reality & Physical-Digital Trust**.
