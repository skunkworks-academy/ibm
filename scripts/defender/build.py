"""Render static, crawlable Academy pilot pages before the IBM publication pass."""
from html import escape as e
import json

from .lessons import LESSONS
from .operations import OPERATIONS
from .tools import REFERENCES, practice, shortcuts
from .aws import CLOUD_REFS, aws_content
from .connectivity import connectivity_content

ROUTE = "/storage-defender/"
HOST = "https://ibm.skunkworksacademy.com"
ACADEMY = "https://www.skunkworksacademy.com"
REG = ACADEMY + "/course-registration/?course=SKA-DP-101"
TITLE = "Cluster operations with IBM Storage Defender Data Protect"
UNITS = LESSONS + OPERATIONS
DOC = "https://www.ibm.com/docs/en/storage-defender/base?topic="
SOURCES = {
    **CLOUD_REFS,
    "telemetry": ("IBM support traffic and firewall requirements", DOC+"cluster-opening-firewall-ports-existing-security-group"),
    "http": ("HTTP response codes including 407 and 503 · RFC 9110", "https://www.rfc-editor.org/rfc/rfc9110.html#section-15"),
    "cert": ("Certificate validity · RFC 5280", "https://www.rfc-editor.org/rfc/rfc5280.html#section-4.1.2.5"),
    "product": ("Data Protect product capabilities", "https://www.ibm.com/products/storage-defender/data-protect"),
    "guides": ("Data Protect documentation and release-specific User Guides", DOC+"storage-defender-data-protect"),
    "plugins": ("Support for integrations and applications", REFERENCES["plugins"][1]),
    "redbook": ("IBM Redbooks, IBM Storage Defender: IBM Data Management Service and IBM Data Protect, chapter 3 (PDF)", "https://www.redbooks.ibm.com/redbooks/pdfs/sg248554.pdf"),
    "hardware": ("Third-party hardware support matrix", "https://www.ibm.com/support/pages/ibm-storage-defender-data-protect-third-party-hardware-support-matrix"),
    "software": ("Third-party software support matrix", "https://www.ibm.com/support/pages/ibm-storage-defender-data-protect-third-party-software-support-matrix"),
    "nodes": ("Node setup", DOC+"cluster-setting-up-nodes"),
    "plan": ("Planning worksheets", DOC+"installation-planning-worksheets"),
    "addresses": ("Network planning worksheet", DOC+"installation-worksheet-verifying-network-requirements"),
    "network": ("Cluster network requirements", DOC+"cluster-verifying-network-requirements"),
    "discovery": ("Discovery and setup diagnostics", DOC+"troubleshooting-resolving-node-detection-cluster-creation-issues"),
    "create": ("Initial cluster settings", DOC+"cluster-creating-initial"),
    "claim": ("Connecting to Data Management", DOC+"connections-connecting-cluster"),
    "capacity": ("Capacity prediction", DOC+"assist-cluster-capacity-prediction"),
    "upgrade": ("Upgrade procedure", DOC+"management-upgrading-clusters"),
    "support": ("Support information and release-specific guides", "https://www.ibm.com/support/pages/ibm-storage-defender-data-protect-support-information")
}
READING = ("guides", "product", "redbook", "hardware", "software", "plugins", "support")


def rack():
    """Original diagram. All state and labels have a text equivalent below."""
    drawers = []
    for i in range(4):
        bays = "".join(f'<rect x="{j*15+14}" y="9" width="11" height="27" fill="currentColor" opacity=".49"/>'
                       f'<path d="M{j*15+17} 30h5" stroke="white"/>' for j in range(11))
        drawers.append(f"""<g transform="translate(86 {128+i*51})">
        <g transform="skewY(10)">
        <rect width="230" height="44" fill="var(--sk-group-charcoal)" stroke="currentColor"/>
        {bays}
        <circle cx="193" cy="17" r="4" fill="currentColor"/>
        <text x="186" y="34" font-size="11" fill="white">J4{i+1}</text></g>
        <path d="M230 40.55l105-66v44l-105 66Z" fill="var(--sk-group-carbon)" stroke="currentColor"/>
        <path d="M0 0l105-66 230 40.55-105 66Z" fill="var(--ibm-action)" stroke="currentColor"/>
        <path d="M248 49l68-43" stroke="currentColor" opacity=".6"/></g>""")
    return f"""<div class="rack">
    <div class="rack-label"><span>JHB-01 / Rack A</span><span>Simulation</span></div>
    <svg viewBox="0 0 506 390" aria-hidden="true" focusable="false">
    <defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 0H20V20" fill="none" stroke="currentColor" opacity=".15"/></pattern></defs>
    <rect width="506" height="390" fill="url(#grid)"/>
    <g fill="none" stroke="currentColor" opacity=".6"><path d="M50 122v212m-5-212h10m-10 212h10M421 38v251" stroke-dasharray="4 5"/>
    <path d="M86 346l230 40 105-66M86 48h24m-12-12v24M396 346h24m-12-12v24"/></g>
    {''.join(reversed(drawers))}
    <g transform="translate(217 102) skewY(10) skewX(-51)" fill="white"><rect width="87" height="3"/><rect y="8" width="87" height="3"/><rect y="16" width="87" height="3"/></g>
    </svg>
    <div class="rack-label"><span>4 nodes</span><span>96 TiB raw</span><span>1 cluster</span></div></div>"""


def button(text, url, primary=False, attr=""):
    variant = "primary" if primary else "tertiary"
    return f'<a class="cds--btn cds--btn--{variant}" href="{url}" {attr}>{text}<span aria-hidden="true">→</span></a>'


def source_list(keys):
    return '<ul class="sources">' + "".join(f'<li><a href="{e(SOURCES[k][1])}">{e(SOURCES[k][0])}</a></li>' for k in keys) + '</ul>'


def progress():
    return """<div class="progressline"><strong data-progress>0 of 8 lessons complete</strong>
    <progress max="8" value="0" aria-label="Lessons completed"></progress><small data-saved role="status"></small></div>"""


def roadmap():
    rows = []
    for i, u in enumerate(UNITS, 1):
        rows.append(f"""<li><a href="{ROUTE}{u['slug']}/"><span class="serial">{i:02}</span>
        <div><h3>{e(u['title'])}</h3><p>{e(u['goal'])}</p></div>
        <span class="timing">{u['time']} min<span data-state="{u['slug']}"></span></span><span aria-hidden="true">→</span></a></li>""")
    return '<ol class="map">' + ''.join(rows) + '</ol>'


def home():
    return f"""<section class="intro">
    <div><p class="ibm-kicker">Storage operations &nbsp; / &nbsp; SKA-DP-101</p>
    <h1>Cluster operations <span>with IBM Storage Defender Data Protect</span></h1>
    <p class="ibm-lead">The first dispatch leaves at 05:30. Build a cluster for a Johannesburg depot, find a missing recovery point and get five nodes through a maintenance window.</p>
    <div class="ibm-actions">{button("Start lesson 01",ROUTE+"footprint/",True,"data-resume")}{button("View lessons","#lessons")}</div>
    <p class="meta">Foundation / 4 hours / 8 browser labs</p>
    <nav class="jumps" aria-label="Practice and reading"><a href="{ROUTE}connectivity/">Support connectivity lab →</a><a href="{ROUTE}aws/">AWS lab →</a>{shortcuts(("sizing","fragments","storage","support"))}<a href="#resources">IBM resources ↓</a></nav></div>{rack()}</section>
    <section id="lessons" class="split"><div><p class="ibm-kicker">01 / Course plan</p><h2>From an empty rack to a working service</h2>
    {progress()}<p>Each lesson includes an operator briefing, a simulation and three knowledge checks. Pass the lab and correct all three answers to complete the lesson. Retry as often as you need.</p>
    <p><a href="{ROUTE}record/">View your practice record</a></p>
    <p><strong>Optional extension · 35 min</strong><br><a href="{ROUTE}aws/">Plan an AWS deployment and troubleshoot six incidents</a></p>
    <p><strong>Optional lab · 25 min</strong><br><a href="{ROUTE}connectivity/">Troubleshoot a failed Support Site Connectivity Check</a></p></div>{roadmap()}</section>
    {practice('sizing', True)}
    {practice('fragments', True)}{practice('storage', True)}{practice('support', True)}
    <section class="split"><div><p class="ibm-kicker">02 / Before you start</p><h2>Set up for practice</h2></div>
    <div class="prose"><h3>What you need</h3><p>Bring basic IPv4 and virtual machine knowledge. Use a modern browser with JavaScript. No equipment, account or IBM licence is needed for these simulations. Work at your own pace or in pairs. The four-hour estimate includes time to repeat tests and discuss your choices.</p>
    <h3>Working with the case</h3><p>All addresses, assets and events are fictional. Each lab starts from its own snapshot so you can repeat a lesson independently. Use the supplied examples only. The labs make no connections to a cluster.</p>
    <p>Practice results are stored in this browser where available. Export a copy before clearing site data. This independent Academy pilot does not issue IBM credit or a badge. Independent subject review is pending.</p>
    <div class="ibm-actions">{button("Download workbook",ROUTE+"workbook.txt",False,"download")}{button("Enquire about training",REG)}</div></div></section>
    <section class="split" id="resources"><div><p class="ibm-kicker">03 / Reference shelf</p><h2>IBM resources</h2>
    <p>Use chapter 3 for the architecture. For a deployment decision, match the User Guide and both compatibility matrices to the installed release.</p></div>
    <div>{source_list(READING)}<p>These links open IBM resources online. Some downloads require a support entitlement.</p></div></section>"""


def field(spec):
    key, label, kind, *extra = spec
    if isinstance(kind, list):
        if extra:
            options = ''.join(f'<label class="choice"><input name="{key}" type="checkbox" value="{e(v)}">{e(v)}</label>' for v in kind)
            return f'<fieldset class="wide"><legend>{e(label)}</legend><div class="members">{options}</div></fieldset>'
        options = ''.join(f'<option value="{i}">{e(v)}</option>' for i,v in enumerate(kind))
        control = f'<select id="{key}" name="{key}" class="sk-input" required><option value="">Choose an option</option>{options}</select>'
    else:
        attrs = 'type="number" min="1" max="9999" step="1"' if kind == "number" else f'type="text" placeholder="{e(kind)}" maxlength="64" spellcheck="false"'
        control = f'<input id="{key}" name="{key}" class="sk-input" {attrs} required autocomplete="off">'
    return f'<div class="sk-field"><label for="{key}">{e(label)}</label>{control}</div>'


def check(q, i):
    question, answers, right, why = q
    options = ''.join(f'<label class="choice"><input type="radio" name="q{i}" value="{j}" required>{e(text)}</label>' for j,text in enumerate(answers))
    return f"""<fieldset data-correct="{right}"><legend>{i}. {e(question)}</legend>{options}
    <p class="result" hidden><strong></strong> {e(why)}</p></fieldset>"""


def table(rows):
    if not rows:
        return ""
    header = "".join(f'<th scope="col">{e(cell)}</th>' for cell in rows[0])
    body = "".join('<tr>'+''.join(f'<td>{e(cell)}</td>' for cell in row)+'</tr>' for row in rows[1:])
    return f'<table><caption>Simulator readings</caption><thead><tr>{header}</tr></thead><tbody>{body}</tbody></table>'


def sidebar(u=None):
    links = ''.join(f'<li><a href="{ROUTE}{item["slug"]}/" '+
                    ('aria-current="page"' if item==u else '')+
                    f'><span>{i:02}</span> {e(item["title"])}<span data-state="{item["slug"]}"></span></a></li>' for i,item in enumerate(UNITS,1))
    return f"""<aside aria-label="Learning path"><div><a href="{ROUTE}">← Course overview</a>{progress()}
    <nav aria-label="All lessons"><ol>{links}</ol></nav>
    <a href="{ROUTE}record/">Your practice record →</a></div></aside>"""


def aws_page():
    return f"""<div class="layout">{sidebar()}<article>
    {aws_content()}
    <section id="references"><h2>IBM and AWS references</h2>
    {source_list((*CLOUD_REFS,"software","support"))}</section>
    <nav class="forward" aria-label="Continue"><a href="{ROUTE}">← Course overview</a>
    {button("Size the protection plan",ROUTE+"capacity/",True)}</nav></article></div>"""


def connectivity_page():
    return f"""<div class="layout">{sidebar()}<article>
    {connectivity_content(check)}
    <section id="references"><h2>IBM guidance and protocol references</h2>
    {source_list(("telemetry","guides","support","http","cert"))}</section>
    <nav class="forward" aria-label="Continue"><a href="{ROUTE}">← Course overview</a>
    {button("Choose a support route",ROUTE+"#support",True)}</nav></article></div>"""


def lesson(u, n):
    extras = {"capacity": ("sizing", "storage", "fragments"), "operations": ("support",)}.get(u["slug"], ())
    prev = ROUTE if n == 1 else ROUTE + UNITS[n-2]['slug'] + "/"
    following = ROUTE + (UNITS[n]['slug'] if n < 8 else 'record') + '/'
    text = ''.join(f'<section><h2>{e(title)}</h2><p>{e(a)}</p><p>{e(b)}</p></section>' for title,a,b in u['sections'])
    extension = f'<p>Optional practice · <a href="{ROUTE}aws/">AWS implementation and troubleshooting lab</a></p>' if u['slug'] in ('footprint','capacity','operations') else ''
    if u["slug"] in ("network", "readiness", "operations"):
        extension += f'<p>Optional lab · <a href="{ROUTE}connectivity/">Troubleshoot a failed Support Site Connectivity Check</a></p>'
    return f"""<div class="layout">{sidebar(u)}
    <article><p class="ibm-kicker">Lesson {n:02} / 08 &nbsp; · &nbsp; {u['time']} min</p><h1>{e(u['title'])}</h1>
    <p class="ibm-lead">{e(u['hook'])}</p>
    <p class="objective"><strong>Goal</strong> &nbsp; {e(u['goal'])}</p>
    {extension}
    <nav class="jumps" aria-label="On this page">{shortcuts(extras)}<a href="#lab">Lab {n:02} ↓</a><a href="#check">Knowledge check ↓</a><a href="#references">IBM references ↓</a></nav>
    <div class="prose">{text}
    <div class="example"><strong>Worked example</strong><p>{e(u['example'])}</p></div></div>
    {''.join(practice(k) for k in extras)}
    <section id="lab" class="panel"><p class="ibm-kicker">Lab {n:02} &nbsp; / &nbsp; Browser simulation</p>
    <h2>{e(u['lab'])}</h2><p>{e(u['prompt'])}</p>{table(u.get("table"))}
    <form id="sim"><div class="fields">{''.join(field(f) for f in u['fields'])}</div>
    <div class="ibm-actions"><button class="cds--btn cds--btn--primary">{e(u['action'])} →</button>
    <button type="reset" class="cds--btn cds--btn--tertiary">Reset inputs</button></div>
    <div role="status" tabindex="-1" class="receipt" id="receipt"></div></form>
    <div id="event" hidden></div>
    <details><summary>{e(u['reflect'])}</summary><p>{e(u['debrief'])}</p></details></section>
    <section id="check"><p class="ibm-kicker">Self-check &nbsp; / &nbsp; 3 questions</p>
    <h2>Check your understanding</h2><p>Choose one answer per question. You can correct individual answers and check again.</p>
    <form id="quiz">{''.join(check(q,i) for i,q in enumerate(u['checks'],1))}
    <button class="cds--btn cds--btn--primary">Check answers →</button>
    <p id="score" class="receipt" role="status" tabindex="-1"></p></form></section>
    <section id="references"><h2>IBM references</h2>{source_list(u['refs'])}</section>
    <p class="next-status" role="status"></p>
    <nav class="forward" aria-label="Continue"><a href="{prev}">← {'Overview' if n==1 else 'Previous lesson'}</a>
    {button(f"Lesson {n+1:02}" if n<8 else "Review progress",following,True)}</nav></article></div>"""


def record():
    return f"""<section class="split"><div><p class="ibm-kicker">SKA-DP-101 / Practice record</p>
    <h1>Your progress</h1>{progress()}<p>Each row shows your best practice result. Open any lesson to try it again.</p>
    <div class="ibm-actions">{button("Start lesson 01",ROUTE+"footprint/",True,"data-resume")}<button class="cds--btn cds--btn--tertiary" id="export">Save record ↓</button></div>
    <p>Save a plain-text copy of successful lab results and best scores. This is a personal study record without a verified identity or formal grade.</p>
    <div id="copy-record" hidden><label for="copy-text">If your browser blocks downloads, copy your record here.</label>
    <textarea id="copy-text" class="sk-input" rows="10" readonly></textarea></div>
    <details><summary>Clear local progress</summary>
    <p>This removes this course’s results from this browser. Download a copy first if needed.</p>
    <button class="cds--btn cds--btn--tertiary" id="clear">Confirm removal</button></details></div>{roadmap()}</section>
    <section class="split"><div><p class="ibm-kicker">Reference shelf</p><h2>Keep practising</h2></div>
    <div><p>Repeat a lab with one changed input. Predict the outcome, compare the receipt and record your reasoning in the <a download href="{ROUTE}workbook.txt">workbook</a>. For real equipment, use the documentation for your platform and release. Some IBM resources require an entitled account.</p>
    {source_list(SOURCES)}<a href="{REG}">Ask about facilitated training →</a></div></section>"""


def build_course(folder):
    assert len(UNITS) == len({u["slug"] for u in UNITS}) == 8
    assert sum(u["time"] for u in UNITS) == 240
    assert all(len(u["checks"]) == 3 and all(0 <= q[2] < len(q[1]) for q in u["checks"]) for u in UNITS)
    pages = [("",TITLE,"Plan, create and maintain a simulated cluster in eight interactive labs. Practise IP allocation, expansion, recovery checks and upgrades.",home())]
    pages.extend((u['slug'],u['title'],u['goal'],lesson(u,n)) for n,u in enumerate(UNITS,1))
    pages.append(("aws","Deploy and troubleshoot Data Protect on AWS","Practise NGCE service selection, regional vCPU quotas, bucket restrictions and six recovery and deployment incidents.",aws_page()))
    pages.append(("connectivity","Support Site Connectivity Check troubleshooting lab","Read simulated Data Protect logs, investigate eight causes, verify the outcome and answer five knowledge checks.",connectivity_page()))
    pages.append(("record","Your practice record","Review your results, revisit a lab and export a personal study record.",record()))
    for slug, title, desc, body in pages:
        url = HOST + ROUTE + (slug+"/" if slug else "")
        target = folder / slug
        target.mkdir(parents=True,exist_ok=True)
        schema = {"@context":"https://schema.org","@type":"Course" if not slug else "LearningResource",
                  "name":title,"description":desc,"url":url,"inLanguage":"en-ZA",
                  "provider":{"@type":"Organization","name":"Skunkworks Academy","url":ACADEMY+"/"}}
        if not slug:
            schema.update(courseCode="SKA-DP-101",timeRequired="PT4H",educationalLevel="Foundation")
        full_title = title + (" | SKA-DP-101" if slug else "") + " | Skunkworks Academy"
        extra_script = f'<script defer src="{ROUTE}connectivity.js"></script>' if slug == "connectivity" else ""
        (target/"index.html").write_text(f"""<!doctype html>
<html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(full_title)}</title><meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}"><meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}">
<meta property="og:type" content="website"><meta name="color-scheme" content="light dark">
<link rel="icon" href="{ACADEMY}/images/favicon-search.png">
<link rel="stylesheet" href="{ROUTE}brand/tokens.css"><link rel="stylesheet" href="{ROUTE}brand/components.css">
<link rel="stylesheet" href="{ROUTE}course.css">
<link rel="stylesheet" href="{ROUTE}tools.css">
<script type="application/ld+json">{json.dumps(schema)}</script>
<script defer src="{ROUTE}course.js"></script>
<script defer src="{ROUTE}tools.js"></script>{extra_script}
<script defer src="{ROUTE}activity.js"></script></head>
<body data-ad-inventory="ineligible"><a class="ibm-skip" href="#ibm-learning">Skip to course</a>
<main id="ibm-learning" class="dp" tabindex="-1" data-page="{slug}">
<div class="ibm-wrap"><nav class="crumb" aria-label="Breadcrumb">
<a href="/">IBM learning</a><span>/</span><a href="{ROUTE}">SKA-DP-101</a>
<a href="{ROUTE}record/">Practice record ↗</a></nav>
<noscript>Reading and the workbook are available. Enable JavaScript to run labs, check answers and save progress.</noscript>
<details id="dp-privacy" hidden>
<summary>Course analytics · <span id="dp-status">Off</span></summary>
<p>Help the Academy improve this course. Google Analytics counts visits, lab attempts, practice outcomes and resource clicks. We exclude names, answers and lab inputs.</p>
<p>Optional cookies and your choice last up to 90 days. Change this here anytime. Progress works either way. <a href="{ACADEMY}/privacy.html">Privacy policy</a></p>
<div class="ibm-actions">
<button type="button" class="cds--btn cds--btn--tertiary" id="dp-allow">Allow analytics</button>
<button type="button" class="cds--btn cds--btn--tertiary" id="dp-deny">Keep off</button>
</div></details>
<span role="status" id="dp-note"></span>
{body}
<div class="tail"><span>Skunkworks Academy &nbsp; / &nbsp; Independent practice course</span>
<a href="{ROUTE}workbook.txt" download>Workbook ↓</a><a href="{ACADEMY}/courses/storage-defender-cluster-operations">Catalogue</a>
<a href="{REG}">Training enquiry</a></div></div></main></body></html>""",encoding="utf-8")
    workbook = [TITLE, "SKA-DP-101  /  Skunkworks Academy  /  Practice workbook",
                "Use fictional values only. No credentials or identifying details.",
                "Keep a copy locally. Your browser results are exported separately."]
    for n,u in enumerate(UNITS,1):
        workbook += ["",f"{n:02}  {u['title']}  /  {u['time']} min",HOST+ROUTE+u["slug"]+"/",u["goal"],u["prompt"]]
        workbook += [" | ".join(row) for row in u.get("table",[])]
        workbook += [f[1]+"  ______________________" for f in u["fields"]]
        workbook += ["Prediction  ______________________","Observed result  ______________________",
                     "One changed input and its effect  ______________________",u["reflect"],"______________________",
                     "Evidence to request before a real change  ______________________"]
    workbook += ["", "Optional practice tools", HOST+ROUTE+"#fragments",
                 "For a 12 TiB payload, compare 4 + 2 and 8 + 2. Predict the encoded sizes and test losing D1, D2 and P1.",
                 "Parity cost and recovery limits  ______________________", "", HOST+ROUTE+"#storage",
                 "Create two views in Finance. Which settings do they share? Who can delete a sealed invoice on days 4 and 30?",
                 "Inherited settings and access decisions  ______________________", "", HOST+ROUTE+"#support",
                 "Compare an IBM installation fault with a separately contracted Cohesity incident. What confirms the first contact?",
                 "Support owner and evidence to include  ______________________"]
    workbook += ["", "Virtual node sizing", HOST+ROUTE+"#sizing",
                 "Calculate x/y for 12 TiB of data and 512 GiB of metadata. What is the smallest whole GiB increase that achieves x/y <= 16?",
                 "Ratio, shortfall and release guide to consult  ______________________",
                 "", "Optional AWS lab / 35 min", HOST+ROUTE+"aws/",
                 "Compare three Core and three Performance nodes with 24 Standard vCPUs already in use. Calculate the required quota.",
                 "Demand, headroom and constraints  ______________________",
                 "For each incident, record the first useful signal, your decision and proof of service recovery."]
    workbook += [f"Incident {i:02}  ______________________" for i in range(1,7)]
    workbook += ["", "Optional Support Site Connectivity Check lab / 25 min", HOST+ROUTE+"connectivity/",
                 "Capture the first failure, corroborating evidence, approved action and rerun result. Which ticket stays red and why?"]
    workbook += [f"Ticket {i:02}  Evidence ________  Action ________  Result ________" for i in range(1,9)]
    workbook += ["Handover owner and impact ________  Knowledge checks ____ / 5",
                 "", "IBM, AWS and protocol resources / online", *[SOURCES[key][0]+"\n"+SOURCES[key][1] for key in (*READING,*CLOUD_REFS,"telemetry","http","cert")]]
    (folder/"workbook.txt").write_text("\n".join(workbook)+"\n",encoding="utf-8")
