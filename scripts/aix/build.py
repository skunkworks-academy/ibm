"""Generate independent, deep-linkable AIX lessons in the Academy IBM shell."""
from html import escape as e
import json

from ibm_site_contract import ACADEMY, ORIGIN
from .checklist import checklist, grid
from .lessons import LESSONS, REHEARSALS
from .workshops import WORKSHOPS, directory, workshop

ROOT = "/aix-power11/"
CODE = "SKA-AIX-101"
TITLE = "Deploy IBM AIX 7.3 on Power11"
SUPPORT = "https://www.ibm.com/support/pages/node/"
POWER = "https://www.ibm.com/docs/en/power11/9242-21T?topic="
AIX = "https://www.ibm.com/docs/en/aix/7.3.0?topic="
SOURCES = {
    "machine": ("Power S1122 installation and service information", "https://www.ibm.com/docs/en/power11/9824-22A?topic=9824-22a-power-s1122"),
    "processor": ("AIX levels and processor compatibility modes", SUPPORT + "7282898"),
    "virtual": ("S1122 · AIX with virtual I/O only", SUPPORT + "7240640"),
    "all": ("S1122 · AIX with all I/O configurations", SUPPORT + "7240641"),
    "vmap": ("S1122 · supported VIOS levels", SUPPORT + "7240631"),
    "console": ("IBM Redbooks · HMC requirements for Power11 systems", "https://www.redbooks.ibm.com/docs/MD260032/MD260032-05.html"),
    "flrt": ("Fix Level Recommendation Tool for Power", "https://esupport.ibm.com/customercare/flrt/power"),
    "partition": ("Create logical partitions with an HMC", POWER + "hmc-creating-logical-partitions"),
    "quick": ("AIX 7.3 Installation Quick Start Guide (PDF)", "https://www.ibm.com/docs/en/ssw_aix_73/pdf/quickinstall73.pdf"),
    "release": ("AIX 7.3 release notes and installation requirements", AIX + "notes-aix-73-release"),
    "cpu": ("Processing units per virtual processor", POWER + "processors-software-firmware-requirements-processing-units"),
    "vios": ("Resources for creating a VIOS", POWER + "planning-specifications-required-create-virtual-io-server"),
    "npiv": ("Redundancy with virtual Fibre Channel adapters", POWER + "considerations-redundancy-configuration-using-virtual-fibre-channel-adapters"),
    "redundancy": ("VIOS partition and system redundancy", POWER + "hmc-vios-partition-system-redundancy"),
    "bos": ("Install the Base Operating System", AIX + "installing-base-operating-system"),
    "overwrite": ("New and complete overwrite from media", AIX + "aix-installing-new-complete-overwrite-bos-from-media"),
    "nim": ("NIM resources for BOS installation", AIX + "operation-nim-bos-installation-data"),
    "commands": ("AIX 7.3 command references and manuals", AIX + "aix-pdfs"),
    "lparstat": ("Interpret lparstat output", AIX + "l-lparstat-command"),
    "rmc": ("Troubleshoot the HMC to LPAR RMC connection", "https://www.ibm.com/docs/en/power11/9856-22H?topic=hmc-troubleshooting-rmc-connection-between-logical-partition"),
    "backup": ("Create and verify system backups", AIX + "backups-creating-system"),
    "security": ("AIX security checklist", AIX + "security-checklist"),
}


def sources(keys):
    links = ''.join(f'<li><a href="{e(SOURCES[k][1])}">{e(SOURCES[k][0])}</a></li>' for k in keys)
    return f'<ul class="sources">{links}</ul>'


def link(label, url, primary=False, ident=""):
    variant = "primary" if primary else "tertiary"
    attr = f' id="{ident}"' if ident else ""
    return f'<a href="{url}"{attr} class="cds--btn cds--btn--{variant}">{e(label)} <span aria-hidden="true">→</span></a>'


def topology():
    """Two routes to one LUN. Text below conveys the simulated outcome."""
    return """<figure class="topology">
    <figcaption><span>JHB / Power S1122</span><span>NPIV storage</span></figcaption>
    <svg role="img" aria-label="AIX-PROD-01 reaches JHB-07 via VIOS A and fabric A, or VIOS B and fabric B." viewBox="0 0 440 260">
    <defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="currentColor" opacity=".24"/></pattern></defs>
    <rect width="440" height="260" fill="url(#dots)"/>
    <g text-anchor="middle" fill="currentColor" font-size="16">
    <g class="route-a"><path d="M184 48v18H106v146" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="35" y="82" width="142" height="40"/><text x="106" y="107">VIOS A</text>
    <rect x="35" y="146" width="142" height="40"/><text x="106" y="171">Fabric A</text></g>
    <g class="route-b"><path d="M256 48v18H334v146" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="263" y="82" width="142" height="40"/><text x="334" y="107">VIOS B</text>
    <rect x="263" y="146" width="142" height="40"/><text x="334" y="171">Fabric B</text></g>
    <rect x="100" y="6" width="240" height="42"/><text x="220" y="32">AIX-PROD-01</text>
    <rect x="35" y="212" width="370" height="42"/><text x="220" y="238">JHB-07   /   100 GB boot LUN</text>
    </g></svg>
    <div class="switches" role="group" aria-label="Simulate a single failure">
    <button data-loss="none" aria-pressed="true">Both online</button>
    <button data-loss="a" aria-pressed="false">Lose VIOS A</button>
    <button data-loss="b" aria-pressed="false">Lose VIOS B</button></div>
    <p id="path-state" role="status">Two independent paths reach one boot disk.</p></figure>"""


def home():
    rows = ''.join(f"""<li><a href="{ROOT}{unit.slug}/" data-unit="{unit.slug}">
        <span class="seq">{i:02}</span><div><h3>{e(unit.title)}</h3><p>{e(unit.goal)}</p></div>
        <span class="duration">{unit.minutes} min<small></small></span></a></li>""" for i,unit in enumerate(LESSONS, 1))
    return f"""<section class="ibm-intro">
    <div><p class="ibm-kicker">Infrastructure &amp; Power &nbsp; / &nbsp; {CODE}</p>
    <h1>Deploy IBM AIX 7.3<br><span>on Power11</span></h1>
    <p class="ibm-lead">A Johannesburg dispatch centre is moving to a new server. Can you keep orders flowing if a storage path fails? Build the partition, read the first boot logs and decide when to roll back.</p>
    <div class="ibm-actions">{link("Start lesson 01",ROOT+LESSONS[0].slug+"/",True,"resume")}{link("Deployment checklist",ROOT+"checklist/")}</div>
    <p class="meta">Intermediate &nbsp; / &nbsp; 4 hours &nbsp; / &nbsp; 8 browser labs</p>
    <p class="meta"><a href="#lessons">All lessons</a> &nbsp; · &nbsp; <a href="#workshops">3D &amp; KornShell</a> &nbsp; · &nbsp; <a href="#resources">IBM references</a></p></div>
    {topology()}</section>
    <section class="split" id="lessons"><div class="copy">
    <p class="ibm-kicker">Course plan</p><h2>Your deployment</h2>
    <p>Start with basic UNIX, networking and virtualisation skills. Each lesson gives you a fresh snapshot of the same fictional system. Complete the lab and both knowledge checks to finish a lesson. You can retry any step.</p>
    <p>Allow four hours including the eight follow-up scenarios, reference reading and worksheet practice. Use a browser with JavaScript to run the exercises.</p>
    <strong id="total">0 of 8 lessons complete</strong><progress value="0" max="8" aria-label="Lessons complete"></progress>
    <p class="meta" id="save-state" role="status">Best results stay in this browser. Download your record before clearing site data.</p>
    <div class="ibm-actions"><button id="download" class="cds--btn cds--btn--tertiary">Save practice record ↓</button></div>
    <div id="copy" hidden><label for="record">If the download is blocked, copy this text.</label>
    <textarea rows="8" id="record" readonly></textarea></div>
    <details><summary>Clear practice results</summary><p>Remove this course’s scores and exercise completion flags from this browser.</p>
    <button id="clear" class="cds--btn cds--btn--tertiary">Confirm removal</button></details>
    </div><ol class="roadmap">{rows}</ol></section>
    {directory(ROOT)}
    <section class="split" id="resources"><div class="copy"><p class="ibm-kicker">Before real work</p><h2>IBM references</h2>
    <p>Check the exact model, firmware and software levels on the change date. General Power11 topics may open on a different model. Select the correct machine type before following a hardware procedure.</p>
    <p>These Academy exercises run entirely in your browser. They require no Power hardware and provide no IBM certification, production authorisation or formal grade.</p>
    {link("Discuss team training",ACADEMY+"/course-registration/?course="+CODE)}</div>
    {sources(["machine","processor","virtual","all","vmap","flrt","quick","commands","security","backup"])}</section>"""


def field(spec, idx):
    label, options, right, coaching = spec
    if isinstance(options, list):
        items = ''.join(f'<option value="{i}">{e(v)}</option>' for i,v in enumerate(options))
        control = f'<select required id="f{idx}" name="f{idx}"><option value="">Choose an option</option>{items}</select>'
    else:
        right = options
        step = "0.01" if "(PU)" in label else "1"
        control = f'<input required id="f{idx}" name="f{idx}" type="number" min="0" max="99999" step="{step}">'
    return f"""<div data-answer="{right}"><label for="f{idx}">{e(label)}</label>{control}
    <p class="feedback" hidden><strong></strong> {e(coaching)}</p></div>"""


def question(spec, idx):
    prompt, answers, right, coaching = spec
    radios = ''.join(f'<label><input required type="radio" name="q{idx}" value="{i}"><span>{e(v)}</span></label>'
                     for i,v in enumerate(answers))
    return f"""<fieldset data-answer="{right}"><legend>{idx}. {e(prompt)}</legend>{radios}
    <p class="feedback" hidden><strong></strong> {e(coaching)}</p></fieldset>"""


def lesson(unit, number):
    rehearsal, answer = REHEARSALS[unit.slug]
    notes = ''.join(f'<h3>{e(title)}</h3><p>{e(body)}</p>' for title,body in unit.notes)
    fields = ''.join(field(item, i) for i,item in enumerate(unit.fields))
    questions = ''.join(question(item, i) for i,item in enumerate(unit.checks, 1))
    extra = {
        "capacity": '<p id="bounds" role="status">Enter VPs and entitlement to calculate the allowed range and average share.</p>',
        "paths": '<p id="survival" role="status">Choose a second route to see the four single-failure tests.</p>',
    }.get(unit.slug, "")
    prev = ROOT + LESSONS[number-2].slug + "/" if number > 1 else ROOT
    onward = link(f"Next lesson {number+1:02}",ROOT+LESSONS[number].slug+"/",True) if number < len(LESSONS) else link("Review progress",ROOT+"#lessons",True)
    return f"""<section class="heading"><p class="ibm-kicker">{CODE} &nbsp; / &nbsp; Lesson {number:02} of 08 &nbsp; / &nbsp; {unit.minutes} min</p>
    <h1>{e(unit.title)}</h1><p class="ibm-lead">{e(unit.goal)}</p>
    <nav class="jumps" aria-label="Lesson sections"><a href="#workshop">3D &amp; KornShell ↓</a><a href="#lab">Try the lab ↓</a><a href="#check">Knowledge check ↓</a>
    <a href="#reading">IBM references ↓</a></nav>
    <p class="meta" id="best" role="status"></p><p class="meta" id="save-state" role="status"></p></section>
    {workshop(unit.slug)}
    <section class="split"><div><p class="ibm-kicker">01 / Briefing</p><h2>Operator notes</h2></div>
    <div class="copy">{notes}</div></section>
    <section id="lab" class="split"><div class="copy"><p class="ibm-kicker">02 / Simulation</p><h2>Make your decision</h2>
    <p>{e(unit.task)}</p><p class="meta">Fictional evidence. No changes are made to a server.</p></div>
    <div>{grid(unit.evidence[0], unit.evidence[1:])}
    <form id="practice" autocomplete="off">{fields}{extra}
    <button class="cds--btn cds--btn--primary">Check lab →</button><p role="status" class="result"></p></form></div></section>
    <section id="check" class="split"><div class="copy"><p class="ibm-kicker">03 / Review</p><h2>Knowledge check</h2>
    <p>Answer both questions, then check the reasoning. Pass the lab and score 2 out of 2 to complete this lesson.</p></div>
    <form id="quiz" autocomplete="off">{questions}<button class="cds--btn cds--btn--primary">Check answers →</button>
    <p role="status" class="result"></p></form></section>
    <section class="split"><div><p class="ibm-kicker">04 / Follow-up scenario</p><h2>What changes?</h2></div>
    <div class="copy"><p>{e(rehearsal)}</p><details><summary>Compare your reasoning</summary><p>{e(answer)}</p></details></div></section>
    <section class="split" id="reading"><div><p class="ibm-kicker">05 / Further reading</p><h2>IBM references</h2></div>{sources(unit.reading)}</section>
    <nav class="ibm-actions" aria-label="Lesson navigation">{link("Previous lesson" if number>1 else "Course overview",prev)}{onward}</nav>"""


def build_aix(folder):
    assert list(WORKSHOPS) == [u.slug for u in LESSONS]
    assert len(set(u.slug for u in LESSONS)) == len(LESSONS) == 8
    assert sum(u.minutes for u in LESSONS) == 240
    pages = [("", TITLE, "Plan, install and verify AIX on an IBM Power S1122 using eight interactive labs and a printable deployment and recovery checklist.", home())]
    for i, unit in enumerate(LESSONS, 1):
        assert len(unit.checks) == 2 and unit.fields
        for _, choices, right, why in unit.checks + unit.fields:
            assert why and (0 <= right < len(choices) if isinstance(choices,list) else choices > 0)
        pages.append((unit.slug, unit.title, unit.goal, lesson(unit, i)))
    pages.append(("checklist", "Power11 AIX deployment checklist",
                  "Print an eleven-phase AIX deployment record with a resource worksheet, rollback plan and acceptance checks.", checklist()))
    for slug, title, desc, body in pages:
        dest = folder / slug
        dest.mkdir(parents=True, exist_ok=True)
        url = ORIGIN + ROOT + (slug + "/" if slug else "")
        meta = {"@context":"https://schema.org", "@type":"LearningResource" if slug else "Course",
                "name":title, "description":desc, "url":url, "inLanguage":"en-ZA",
                "provider":{"@type":"Organization", "name":"Skunkworks Academy", "url":ACADEMY+"/"}}
        if not slug:
            meta.update(courseCode=CODE, timeRequired="PT4H", educationalLevel="Intermediate")
        assets = f'<link rel="stylesheet" href="{ROOT}workshop.css">' if slug != "checklist" else ""
        if slug in WORKSHOPS:
            assets += f'<script type="module" src="{ROOT}workshop.mjs"></script>'
        (dest/"index.html").write_text(f"""<!doctype html>
<html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} | {CODE} | Skunkworks Academy</title><meta name="description" content="{e(desc)}">
<meta name="color-scheme" content="light dark"><link rel="canonical" href="{url}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}"><meta property="og:type" content="website">
<link rel="icon" href="{ACADEMY}/images/favicon-search.png">
<link rel="stylesheet" href="{ROOT}course.css"><script defer src="{ROOT}course.js"></script>
{assets}
<script type="application/ld+json">{json.dumps(meta)}</script></head>
<body data-ad-inventory="ineligible"><a href="#ibm-learning" class="ibm-skip">Skip to course</a>
<main id="ibm-learning" class="aix" data-lesson="{slug}" tabindex="-1"><div class="ibm-wrap">
<nav class="crumb screen" aria-label="Breadcrumb"><a href="/">IBM learning</a><a href="/infrastructure-power/">Infrastructure &amp; Power</a>
<a href="{ROOT}#lessons">{CODE}</a><a href="{ROOT}checklist/">Print checklist ↗</a></nav>
<noscript>Enable JavaScript for simulations and progress. You can read lessons and print the checklist without it.</noscript>
{body}
<div class="screen ibm-endnote"><span>Skunkworks Academy · Independent practice course</span>
<a href="{ROOT}#lessons">All lessons</a><a href="{ROOT}checklist/">Deployment checklist</a></div>
</div></main></body></html>""", encoding="utf-8")
