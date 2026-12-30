"""Builds resume.html from the data below. Run: python build_resume.py"""

import re
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
GEAR = re.search(r'const TOOTH = "([^"]+)"', (HERE / "assets/inspect.js").read_text()).group(1)

# (date, label, detail, kind, row): row staggers the labels above the belt
MILESTONES = [
    (date(2021, 8, 1), "B.E.", "Mechanical", "study", 0),
    (date(2022, 7, 1), "DIMAAG-AI", "Software Engineer", "work", 1),
    (date(2025, 1, 1), "DIMAAG-AI", "Associate Senior", "work", 0),
    (date(2025, 9, 15), "BMW TechWorks", "Associate Senior", "work", 1),
    (date(2026, 5, 15), "M.Tech", "AI and ML", "study", 0),
]
START, END = date(2021, 3, 1), date(2027, 1, 1)


def x(d: date) -> float:
    return 1000 * (d - START).days / (END - START).days


def belt() -> str:
    out = ['<svg class="belt" viewBox="0 0 1000 196" role="img" aria-label="Career timeline: B.E. 2021, joined DIMAAG-AI July 2022, '
           'promoted January 2025, joined BMW TechWorks India September 2025, M.Tech May 2026">',
           '<path fill="#2a2e37" d="M0 146h1000v18H0z"/><path fill="#59606e" d="M0 146h1000v4H0z"/>']
    for y in range(2022, 2027):
        out.append(f'<path d="M{x(date(y, 1, 1)):.0f} 164v8" stroke="#15171c" stroke-width="2"/>'
                   f'<text x="{x(date(y, 1, 1)):.0f}" y="189" text-anchor="middle" font-size="15">{y}</text>')
    for d, label, detail, kind, row in MILESTONES:
        cx, top = x(d), 18 + row * 38
        fill = "#1b3fd8" if kind == "work" else "#fff"
        end = "end" if cx > 900 else "middle"
        tx = min(cx + 34, 998) if end == "end" else cx
        out.append(f'<path d="M{cx:.0f} {top + 24}V104" stroke="#15171c" stroke-width="1.5"/>'
                   f'<g transform="translate({cx:.0f} 124) scale(.25)"><path transform="translate(0 3)" d="{GEAR}" fill="{fill}" stroke="#15171c" '
                   f'stroke-width="9" stroke-linejoin="round"/><circle r="26" fill="#15171c"/></g>'
                   f'<text x="{tx:.0f}" y="{top}" text-anchor="{end}" font-size="17" font-weight="800">{label}</text>'
                   f'<text x="{tx:.0f}" y="{top + 17}" text-anchor="{end}" font-size="15">{detail}</text>')
    return "".join(out) + "</svg>"


def job(title: str, org: str, when: str, points: list[str]) -> str:
    return (f'<article><div class="hd"><h3>{title}</h3><p>{when}</p></div><p class="org">{org}</p><ul>'
            + "".join(f"<li>{p}</li>" for p in points) + "</ul></article>")


JOBS = [
    job("Associate Senior Software Engineer", "BMW TechWorks India, Bengaluru", "Sep 2025 to now", [
        "Developed a MiniCPM-inspired streaming vision-language pipeline using continuous prefill and KV-cache reuse, adapting compatible models <b>without retraining</b>.",
        "Benchmarked InternVL3.5 4B and 8B on NVIDIA Jetson AGX Orin: about <b>196 to 202 ms</b> average time to first token in an initial five-query test, plus a 257-frame streaming scenario.",
        "Designed agentic SDLC workflows for coding, multi-repository integration, knowledge bases and coding evaluations on ECU software projects.",
        "Built an assessment platform for AI-native working practices, used for assessment and training across company hubs.",
        "Work inside feature teams as a forward-deployed engineer, from finding the problem to supporting deployment, and coach teams on adoption.",
        "Contributed to automated side-lane parking, and used CARLA to test ADAS and infotainment ECU integration.",
    ]),
    job("Associate Senior Software Engineer, AI/ML", "DIMAAG-AI, Bengaluru", "Jan to Sep 2025", [
        "Led an <b>eight-member team</b> building an edge-deployable, real-time defect-detection system, with containerized inference and automated retraining.",
        "Designed and deployed an enterprise knowledge chatbot over internal documents, product manuals and databases, with dense and sparse retrieval, contextual memory, guardrails and prompt evaluation.",
        "Built a factory quality-report assistant with LangChain, Ollama and ChromaDB, served by FastAPI and Docker on AWS EC2.",
        "Built a defect-explanation module that combines CNN image analysis with LLM-written explanations.",
    ]),
    job("Software Engineer, AI/ML", "DIMAAG-AI, Bengaluru", "Jul 2022 to Jan 2025", [
        "Developed multi-stream, real-time video analytics that detect missing protective equipment.",
        "Built semiconductor anomaly detection using 3D-to-2D conversion and deep CNNs in PyTorch and TensorFlow.",
        "Helped plan features and architecture with the product and safety teams.",
    ]),
]
PROJECTS = [
    ("Agent harness", "agent-harness", "Permissions, budgets, resumable runs and independent checks for LLM agents. Python, no dependencies."),
    ("FINQA", "FINQA_rag_ft", "Cited answers from bank annual reports. Finds the right passage in the top five for 96% of 24 test questions, against 54% for plain keyword search."),
    ("EduLense", "EduLense", "Turns PDFs and lecture videos into quizzes, flashcards and cited answers. TypeScript, Next.js."),
]
SKILLS = [
    ("Generative AI", "LLMs, vision-language models, RAG, hybrid search, agents, fine-tuning, prompt engineering, private LLM hosting"),
    ("AI-native engineering", "Agentic SDLC, coding evaluations, multi-repository integration, knowledge bases, team enablement"),
    ("Computer vision and edge", "OpenCV, TorchVision, Albumentations, detection, segmentation, anomaly detection, KV-cache optimization, Jetson AGX Orin"),
    ("Frameworks", "PyTorch, TensorFlow, LangChain, AutoGen, Hugging Face Transformers, Ollama, InternVL, FAISS, ChromaDB"),
    ("Software and cloud", "Python, FastAPI, REST, Docker, AWS EC2, S3 and ECR, CI/CD, microservices, system design, Agile and Scrum"),
    ("Automotive", "ECU software, ADAS, automated parking, infotainment, CARLA"),
    ("Data science", "NumPy, Pandas, scikit-learn, Redis, Matplotlib, Seaborn, NLP, reinforcement learning, statistics, time series"),
]
EDUCATION = [
    ("M.Tech, AI and Machine Learning", "BITS Pilani, May 2026<br>Generative AI specialization"),
    ("PG Diploma, Data Science and Engineering", "Great Lakes Institute of Management, 2022"),
    ("B.E., Mechanical Engineering", "Malnad College of Engineering, 2021<br>Vice President, Science Association"),
]
CERTS = "Data Analysis with Python (IBM), Python Basic (HackerRank), Python for Data Science, Artificial Neural Networks with Keras, Introduction to AI"

CSS = """
@font-face{font-family:Archivo;src:url(assets/archivo.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}
@page{size:A4;margin:0}*{box-sizing:border-box}h1,h2,h3,p,ul,dl,dd{margin:0;padding:0}
html{background:#d5d7db}body{margin:0;color:#15171c;font:10.5pt/1.42 Archivo,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bar{background:#15171c;color:#fff;display:flex;gap:24px;justify-content:center;font-size:16px}.bar a{color:#fff;padding:13px 0;font-weight:600}
.page{width:210mm;height:297mm;margin:24px auto;background:#fff;position:relative;overflow:hidden;box-shadow:0 2px 14px #0003}
header{background:#ffc825;padding:12mm 14mm 0;position:relative}h1{font-size:43pt;font-weight:800;font-stretch:118%;letter-spacing:-.025em;line-height:1}
.role{font-size:14pt;font-weight:600;margin-top:3mm}.con{margin-top:4mm;line-height:1.6}.con a{color:inherit}
.me{position:absolute;right:14mm;top:12mm;width:33mm}.me img{display:block;width:100%;height:41mm;object-fit:cover;border:1.1mm solid #1b3fd8}
.belt{display:block;width:calc(100% + 28mm);margin:5mm -14mm 0;fill:#15171c;font-family:Archivo,Arial,sans-serif}
.body{padding:7mm 14mm}.sum{font-size:12pt;line-height:1.4;margin-bottom:6mm;font-weight:500}
h2{font-size:17pt;font-weight:800;font-stretch:115%;letter-spacing:-.015em;line-height:1.1;margin-bottom:3mm}
article{margin-bottom:5mm;break-inside:avoid}.hd{display:flex;justify-content:space-between;gap:6mm;align-items:baseline}h3{font-size:12pt;font-weight:750;line-height:1.25}.hd p{white-space:nowrap;font-weight:600}
.org{color:#1b3fd8;font-weight:650}ul{list-style:none;margin-top:1.2mm}li{padding-left:4.5mm;position:relative;margin-top:1.1mm}li::before{content:"";position:absolute;left:0;top:.5em;width:2mm;height:2mm;background:#ffc825;outline:.25mm solid #15171c}
.cols{display:grid;grid-template-columns:1.25fr 1fr;gap:0 10mm}dt{font-weight:750}dd{margin-bottom:2.8mm}.proj{background:#15171c;color:#fff;padding:7mm 14mm;margin:3mm -14mm 7mm}.proj h2{color:#ffc825}.proj .g{display:grid;grid-template-columns:repeat(3,1fr);gap:7mm}.proj a{color:#fff}
.k{display:flex;gap:7mm;font-size:10pt;position:absolute;right:14mm;top:61mm}.k i{display:inline-block;width:3mm;height:3mm;border:.3mm solid #15171c;margin-right:1.5mm}
@media print{html{background:#fff}.bar{display:none}.page{margin:0;box-shadow:none;break-after:page}.page:last-child{break-after:auto}}
@media screen and (max-width:820px){.page{width:auto;height:auto;margin:0;box-shadow:none}body{font-size:16px}.body,header{padding-left:18px;padding-right:18px}h1{font-size:38px;padding-right:112px}.me{width:96px;right:18px;top:24px}.me img{height:119px}.role{padding-right:112px}.con{margin-top:44px;overflow-wrap:anywhere}.belt{width:760px;margin:20px 0 0}.bw{overflow-x:auto;margin:0 -18px}.k{position:static;margin-top:16px;font-size:15px}.cols,.proj .g{grid-template-columns:1fr}.proj{margin:0 -18px 28px;padding:24px 18px}.hd{display:block}.sum{font-size:18px}h2{font-size:26px}h3{font-size:19px}li{padding-left:20px}li::before{width:8px;height:8px}}
"""


def build(phone: str = "") -> str:
    contact = " &nbsp; ".join(filter(None, ["Bengaluru, India", phone, '<a href="mailto:mohithhp.personal@gmail.com">mohithhp.personal@gmail.com</a>']))
    dl = lambda rows: "<dl>" + "".join(f"<dt>{a}</dt><dd>{b}</dd>" for a, b in rows) + "</dl>"  # noqa: E731
    projects = "".join(f'<div><h3><a href="https://github.com/mohithhp001/{repo}">{n}</a></h3><p>{d}</p></div>' for n, repo, d in PROJECTS)
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mohith HP resume</title>
<meta name="description" content="Resume of Mohith HP, senior AI/ML engineer in Bengaluru."><link rel="canonical" href="https://mohithhp001.github.io/resume.html"><link rel="icon" href="assets/favicon.svg"><style>{CSS}</style></head><body>
<nav class="bar" aria-label="Resume"><a href="./">Portfolio</a><a href="Mohith_HP_Resume.pdf">Download PDF</a></nav>
<main><section class="page"><header><h1>Mohith HP</h1><p class="role">Senior AI/ML Engineer</p>
<p class="con">{contact}<br><a href="https://www.linkedin.com/in/mohith-hassan-palaksha-67177516b">linkedin.com/in/mohith-hassan-palaksha-67177516b</a><br><a href="https://mohithhp001.github.io">mohithhp001.github.io</a> &nbsp; <a href="https://github.com/mohithhp001">github.com/mohithhp001</a></p>
<div class="me"><img src="assets/mohith.jpg" alt="Mohith HP"></div><div class="bw">{belt()}</div></header>
<div class="body"><p class="sum">I design and ship generative AI, agentic systems and computer vision, with more than four years’ experience across manufacturing and automotive software. I have led an eight-member team and worked inside feature teams from the first problem through to deployment.</p>
<h2>Experience</h2>{JOBS[0]}{JOBS[1]}</div></section>
<section class="page"><div class="body" style="padding-top:12mm">{JOBS[2]}<div class="proj"><h2>Open source</h2><div class="g">{projects}</div></div>
<div class="cols"><div><h2>Skills</h2>{dl(SKILLS)}</div><div><h2>Education</h2>{dl(EDUCATION)}<h2 style="margin-top:5mm">Certifications and courses</h2><p>{CERTS}</p><h2 style="margin-top:7mm">Languages</h2><p>Kannada (native), Hindi (fluent), English (proficient)</p></div></div></div></section></main></body></html>"""


def build_plain(phone: str = "") -> str:
    """One column, no graphics: for job sites that read resumes by machine."""
    rows = lambda items: "".join(f"<p><b>{a}:</b> {b}</p>" for a, b in items)  # noqa: E731
    projects = "".join(f"<p><b>{n}</b> (github.com/mohithhp001/{r}): {d}</p>" for n, r, d in PROJECTS)
    education = "".join(f"<p><b>{a}</b>, {b.replace('<br>', '. ')}</p>" for a, b in EDUCATION)
    contact = " | ".join(filter(None, ["Bengaluru, India", phone, "mohithhp.personal@gmail.com"]))
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Mohith HP resume</title><style>
@page{{size:A4;margin:16mm 17mm}}*{{margin:0;padding:0}}body{{font:10.5pt/1.4 Arial,sans-serif;color:#111}}h1{{font-size:22pt}}h2{{font-size:13pt;margin:5mm 0 2mm;border-bottom:.3mm solid #111}}
h3{{font-size:11pt}}.hd{{display:flex;justify-content:space-between}}article{{margin-bottom:3.5mm}}h2,.hd,.org{{break-after:avoid}}li{{margin:.8mm 0 0 5mm;break-inside:avoid}}p{{margin-top:.8mm;break-inside:avoid}}</style></head><body>
<h1>Mohith HP</h1><p><b>Senior AI/ML Engineer</b></p><p>{contact}</p><p>linkedin.com/in/mohith-hassan-palaksha-67177516b | github.com/mohithhp001 | mohithhp001.github.io</p>
<h2>Summary</h2><p>AI/ML engineer with more than four years of experience in generative AI, agentic systems and computer vision across manufacturing and automotive software. Led an eight-member team and worked inside feature teams from the first problem through to deployment.</p>
<h2>Experience</h2>{"".join(JOBS)}<h2>Projects</h2>{projects}<h2>Skills</h2>{rows(SKILLS)}<h2>Education</h2>{education}
<h2>Certifications and courses</h2><p>{CERTS}</p><h2>Languages</h2><p>Kannada (native), Hindi (fluent), English (proficient)</p></body></html>"""


if __name__ == "__main__":
    (HERE / "resume.html").write_text(build(), encoding="utf-8")
