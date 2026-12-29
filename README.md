# 🌐 Pavan L Poojary &mdash; Developer Portfolio

<div align="center">

[![Live Portfolio](https://img.shields.io/badge/Live_Portfolio-pavanpoojary.vercel.app-38bdf8?style=for-the-badge&logo=vercel&logoColor=black)](https://pavanpoojary.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-pavanpoojary348-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/pavanpoojary348)
[![LeetCode](https://img.shields.io/badge/LeetCode-pavanlpoojary-FFA116?style=for-the-badge&logo=leetcode&logoColor=black)](https://leetcode.com/u/pavanlpoojary/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-pavanlpoojary-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/pavanlpoojary/)

**A fast, responsive developer portfolio built with Python (Flask) and Vanilla JavaScript/CSS — featuring an Executive Cobalt theme, 30fps batched particle canvas, `Ctrl+K` Command Palette, interactive task orchestrator simulator, certificate/achievement lightbox previews, Vercel Web Analytics, and OWASP security headers.**

[Explore Live Website 🚀](https://pavanpoojary.vercel.app)

</div>

---

## 👨‍💻 About Me

Hi! I'm **Pavan L Poojary**, a **third-year Information Science & Engineering (B.Tech)** student at **NMAM Institute of Technology (NMAMIT), Nitte** (`2024–2028`, **CGPA: 8.79/10**) and a Technical Member of the **Finite Loop Club**.

I build reliable software systems in **C++** and **Python** — spanning concurrent task orchestration, real-time telemetry tools, medical image & audio signal processing (`PyTorch`), and full-stack web applications.

---

## ⚡ Highlights & Key Features

- **Executive Cobalt Theme & Performance Tuning**: Static hardware-friendly glow styling, 30fps capped & 3-draw-call batched particle canvas (respects `prefers-reduced-motion`), GPU `scaleX()` scroll progress bar, and zero heavy mobile `backdrop-filter` blur stacks.
- **Interactive Command Palette (`Ctrl + K`)**: Keyboard-navigable fuzzy search across pages, featured repos (Orchestrator, Morph-ViT, Audio DSP, ChainSentinel, C++ LeetCode), resume download, and 1-click email copy.
- **9+ Featured Projects & Live Demos**: Filterable showcase covering **Distributed Systems** (*Distributed Task Orchestrator — 51 PyTest tests*), **Signal/Image Processing** (*Morph-ViT* retinal vessel segmentation, *GTZAN Music Genre Classification*), **Enterprise AI** (*ChainSentinel* on IBM LinuxONE), Web Apps, and Data/ETL pipelines — with an in-browser Orchestrator chaos simulator.
- **Honors & Verified Credentials Lightbox**: Showcases the **NitteDU Achievers' Round Table — Edition 10** trophy & certificate, **Stanford/DeepLearning.AI Supervised ML**, **Infosys Springboard ML**, **SIH 2026 Internal Ideathon**, **IBM Z Datathon 2026**, **IBM**, **Google**, **University of Michigan**, and **MATLAB Onramp**, plus an updated 1-page PDF resume preview modal.
- **Security & Observability**: Strict CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, honeypot + sliding-window rate-limited contact form, and **Vercel Web Analytics** (`/_vercel/insights/script.js`).

---

## 🛠️ Tech Stack

| Category | Technologies |
| :--- | :--- |
| **Backend** | Python 3, Flask, Werkzeug, Flask-Mail |
| **Frontend** | Semantic HTML5, Modern Vanilla CSS, JavaScript (ES6+), Canvas API |
| **Design & UI** | Executive Cobalt Theme, Font Awesome 6, Google Fonts (Outfit, Fira Code) |
| **Analytics & Hosting** | Vercel Serverless Edge (`@vercel/python`), Vercel Web Analytics |
| **Version Control** | Git & GitHub |

---

## 📁 Project Structure

```text
MY-PORTFOLIO/
├── api/
│   └── index.py              # Vercel serverless WSGI entrypoint
├── public/                   # Edge CDN static assets (kept synced with static/)
│   ├── robots.txt
│   ├── sitemap.xml
│   └── static/
├── static/                   # Styles, scripts, photos, resume, and certificates
│   ├── achievements/         # NitteDU Achievers' Round Table trophy & certificate
│   ├── certificates/         # Verified PDF/image certificates for lightbox preview
│   ├── style.css
│   ├── script.js
│   ├── Pavan.jpg
│   └── Pavan_Poojary_Resume.pdf
├── templates/                # Jinja2 HTML templates
│   ├── base.html             # Global layout, navbar, footer & Vercel Analytics
│   ├── index.html            # Home page & highlights
│   ├── about.html            # Education, clubs, honors & achievements
│   ├── projects.html         # 9+ categorized projects & interactive simulator
│   ├── skills.html           # Filterable skills & DSA matrix
│   ├── certificates.html     # Honors spotlight, certificates & resume modal
│   ├── contact.html          # Contact form with live counter & rate limiting
│   ├── 404.html              # Custom 404 error page
│   └── 500.html              # Custom 413 / 500 error page
├── app.py                    # Flask application, security headers & WSGI middleware
├── requirements.txt          # Python dependencies
└── vercel.json               # Vercel headers & serverless rewrite rules
```

---

## 🚀 Local Development Setup

### 1. Clone the repository
```bash
git clone https://github.com/pavanpoojary348/MY-PORTFOLIO.git
cd MY-PORTFOLIO
```

### 2. Create and activate a virtual environment
```bash
python -m venv venv

# Windows (PowerShell):
venv\Scripts\activate

# macOS / Linux:
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the development server
```bash
python app.py
```
Open **[http://localhost:5000](http://localhost:5000)** in your browser.

---

## 📬 Contact & Connect

- 🌐 **Live Website**: [https://pavanpoojary.vercel.app](https://pavanpoojary.vercel.app)
- 🐙 **GitHub**: [github.com/pavanpoojary348](https://github.com/pavanpoojary348)
- 💻 **LeetCode**: [leetcode.com/u/pavanlpoojary](https://leetcode.com/u/pavanlpoojary/)
- 💼 **LinkedIn**: [linkedin.com/in/pavanlpoojary](https://www.linkedin.com/in/pavanlpoojary/)
- 📧 **Email**: [poojaryp379@gmail.com](mailto:poojaryp379@gmail.com)

---

<div align="center">
  <sub>&copy; 2026 Pavan L Poojary &bull; Built with dedication and clean code.</sub>
</div>
