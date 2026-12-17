"""Public practice tools shared between the overview and applicable lessons."""

from html import escape
from .aws import CLOUD_REFS

REFERENCES = {
    **CLOUD_REFS,
    "placement": ("IBM Redbooks, chapter 3, virtual and physical deployment examples (PDF)", "https://www.redbooks.ibm.com/redbooks/pdfs/sg248554.pdf#page=32"),
    "domains": ("IBM Redbooks · Storage domains", "https://www.redbooks.ibm.com/redbooks/pdfs/sg248554.pdf#page=33"),
    "views": ("Cohesity · Views and file access", "https://developers.cohesity.com/v1-cluster-7.3/reference/updateview"),
    "ec": ("IBM · Erasure coding mathematics", "https://www.ibm.com/docs/en/storage-ceph/8.1.0?topic=components-erasure-coding"),
    "fault": ("IBM Redbooks · Data Protect resilience", "https://www.redbooks.ibm.com/redbooks/pdfs/sg248554.pdf#page=36"),
    "ibm": ("IBM · Open a support case", "https://www.ibm.com/support/pages/how-open-case"),
    "plugins": ("IBM · Support responsibilities", "https://www.ibm.com/support/pages/ibm-storage-defender-data-protect-support-integrations-and-applications"),
    "cohesity": ("Cohesity · Support agreement and portal", "https://www.cohesity.com/content/dam/cohesity/agreements-docs/cohesity-global-support-and-services-handbook-en.pdf#page=10")
}

FRAGMENTS = """
<form id="ec" class="practice" autocomplete="off">
  <div class="tool-fields">
    <label>Data fragments (k)<input class="sk-input" id="ec-k" type="number" min="2" max="16" required value="4"></label>
    <label>Parity fragments (m)<input class="sk-input" id="ec-m" type="number" min="1" max="6" required value="2"></label>
    <label>Payload (TiB)<input class="sk-input" id="ec-size" type="number" min="0.01" max="1000000" step="0.01" required value="12"></label>
  </div>
  <div class="presets"><span>Try a stripe</span>
    <button type="button" data-ec="2,1">2 + 1</button><button type="button" data-ec="4,2">4 + 2</button><button type="button" data-ec="8,2">8 + 2</button>
    <button type="button" id="ec-reset">Reset all</button></div>
  <p id="ec-error" role="alert" hidden></p>
  <div id="ec-data">
    <dl class="metrics" aria-live="polite">
      <div><dt>Fragments per stripe</dt><dd id="ec-count">6</dd></div>
      <div><dt>Encoded size</dt><dd id="ec-raw">18 TiB</dd></div>
      <div><dt>Storage efficiency</dt><dd id="ec-eff">66.67%</dd></div>
      <div><dt>Parity overhead</dt><dd id="ec-over">50%</dd></div>
    </dl>
    <p id="ec-work"></p>
    <p id="ec-help">Select a fragment to make it unavailable. Select it again to restore it. D means data and P means parity.</p>
    <div id="ec-blocks" role="group" aria-label="Toggle missing fragments" aria-describedby="ec-help"></div>
    <p id="ec-result" class="verdict" role="status"></p>
    <button type="button" id="ec-restore">Restore all fragments</button>
  </div>
</form>
<details><summary>How does the calculation work?</summary>
<p>One idealised stripe has k equal data fragments and m parity fragments. The encoded size is payload × (k + m) ÷ k. Efficiency divides k by the total number of fragments. Parity overhead divides m by k, so the two percentages use different denominators.</p>
<p>With 12 TiB and 4 + 2, four 3 TiB data fragments need two more 3 TiB parity fragments. That gives 18 TiB encoded. Six TiB of parity is half the original payload and one third of encoded space.</p>
<p>This model assumes a maximum distance separable code and full stripes. Fragment losses are counted within one stripe. A node failure can affect several fragments. Real sizing also depends on supported layouts, placement, rounding, metadata and rebuild space. The calculator does not certify a cluster configuration.</p></details>
"""

DOMAINS = """
<div id="domain-lab" class="practice">
  <p class="tool-heading">JHB-01 / Storage domains</p>
  <div id="domains" role="group" aria-label="Select a storage domain"></div>
  <dl id="domain-settings" class="metrics" aria-live="polite"></dl>
  <div class="tool-heading">Views in the selected domain</div>
  <div id="views" role="group" aria-label="Inspect a view"></div>
  <div id="view-detail" class="readout" aria-live="polite"></div>
  <details id="make-domain"><summary>Create a simulated storage domain</summary>
    <form id="domain-form" autocomplete="off">
      <div class="tool-fields">
        <label>Domain name<input class="sk-input" name="label" value="Finance" maxlength="24" required></label>
        <label>Encryption<select class="sk-input" name="crypt"><option>On</option><option>Off</option></select></label>
        <label>Deduplication<select class="sk-input" name="dedupe"><option>Inline</option><option>Off</option></select></label>
        <label>Compression<select class="sk-input" name="compress"><option>On</option><option>Off</option></select></label>
      </div>
      <p>Use fictional names with letters, digits or hyphens. Treat encryption as a creation decision. These domain settings apply to all views you add here.</p>
      <button class="cds--btn cds--btn--primary">Create domain</button>
    </form>
  </details>
  <details id="make-view"><summary>Add a view to the selected domain</summary>
    <form id="view-form" autocomplete="off">
      <p id="view-parent"></p>
      <div class="tool-fields">
        <label>View name<input class="sk-input" name="label" maxlength="24" required value="invoices"></label>
        <label>Protocol<select class="sk-input" name="protocol"><option>SMB</option><option>NFS</option></select></label>
        <label>Access group<select class="sk-input" name="team"><option>Finance</option><option>Dispatch</option><option>Audit</option></select></label>
        <label>File lock<select class="sk-input" name="lock"><option value="0">Off</option><option value="7">7 days</option><option value="30">30 days</option></select></label>
      </div>
      <p>In this simulation, a file is sealed on day 0 when a lock is selected. The file lock is separate from backup frequency and retention.</p>
      <button class="cds--btn cds--btn--primary">Create view</button>
    </form>
  </details>
  <p id="storage-status" class="verdict" role="status" tabindex="-1"></p>
  <form id="access" autocomplete="off">
    <div class="tool-heading">Test a file operation</div>
    <div class="tool-fields">
      <label>Act as<select class="sk-input" name="team"><option>Finance</option><option>Dispatch</option><option>Audit</option></select></label>
      <label>Operation<select class="sk-input" name="action"><option>Read</option><option>Overwrite</option><option>Delete</option></select></label>
      <label>Days since seal<input class="sk-input" name="age" type="number" min="0" max="365" value="4" required></label>
    </div>
    <button class="cds--btn cds--btn--primary">Test access</button>
    <p id="access-result" class="verdict" role="status"></p>
  </form>
  <button type="button" id="storage-reset">Reset simulation</button>
</div>
<details><summary>Try a finance and audit separation exercise</summary>
<p>Create an encrypted Finance domain with inline deduplication and compression. Add an SMB view called invoices for Finance with a 30-day file lock. Add a second NFS view called review for Audit with no lock. Switch between them and compare the inherited settings.</p>
<p>Test deleting invoices as Finance on day 4, then day 30. Try again as Audit. Expiry removes the time restriction. It never grants another group permission. Here the assigned group has full file permissions before lock checks. Real access also depends on your identity provider, protocol, access rules and lock mode.</p>
<p>Write once, read many (WORM) protects sealed content against change for a defined period. A lock on a view and a lock on individual files are different controls. This exercise models file behaviour only. Resetting the mockup clears fictional records and cannot remove a real DataLock.</p></details>
"""

SUPPORT = """
<div id="support-lab" class="practice">
  <label for="support-case"><strong>Which situation matches your incident?</strong></label>
  <select class="sk-input" id="support-case">
    <option value="ibm">IBM Defender installation or cluster fault</option>
    <option value="cohesity">Cohesity product with direct support</option>
    <option value="plugin">Third-party plug-in malfunction</option>
    <option value="unsure">Contract or support owner unknown</option>
  </select>
  <div id="support-answer" class="readout" aria-live="polite"></div>
  <p><a href="/storage-defender/connectivity/">Investigate a failed support check in the troubleshooting lab →</a></p>
  <details><summary>What should the case contain?</summary>
    <p>Record the entitled product, deployment type, versions, incident time with time zone, affected services and business impact. Include the last successful run, recent changes, reproducible symptoms and redacted error references.</p>
    <p>Share diagnostics through the approved support portal. Keep credentials, tokens and customer records out of the summary. For a critical outage, use the urgent escalation route in your agreement.</p>
  </details>
</div>
"""

SIZING = """
<form id="disk-plan" class="practice" autocomplete="off">
  <div class="tool-fields">
    <label>Data space (x)<input id="disk-x" type="number" class="sk-input" min="0.001" max="1000000" step="0.001" required value="8"></label>
    <label>Data unit<select class="sk-input" id="disk-x-unit"><option>TiB</option><option>GiB</option></select></label>
    <label>Metadata space (y)<input id="disk-y" type="number" class="sk-input" min="0.001" max="1000000" step="0.001" required value="512"></label>
    <label>Metadata unit<select class="sk-input" id="disk-y-unit"><option>GiB</option><option>TiB</option></select></label>
  </div>
  <div class="presets"><span>Try a layout</span>
    <button type="button" data-disks="8,512">At the limit</button>
    <button type="button" data-disks="12,512">Add data</button>
    <button type="button" data-disks="12,1024">Add metadata</button>
  </div>
  <div id="disk-metrics">
    <dl class="metrics">
      <div><dt>Data ÷ metadata</dt><dd id="disk-ratio"></dd></div>
      <div><dt>Metadata needed, rounded up</dt><dd id="disk-min"></dd></div>
      <div><dt>Maximum data at 16:1</dt><dd id="disk-max"></dd></div>
      <div><dt>Extra metadata, whole GiB</dt><dd id="disk-gap"></dd></div>
    </dl>
    <p id="disk-work"></p>
  </div>
  <p id="disk-result" role="status" class="verdict"></p>
</form>
<details><summary>Check the calculation and its limits</summary>
<p>Add the data disks on one node to obtain x. Separately add that node’s metadata disks to obtain y. Exclude the boot disk, cache and external object storage. Use the same units for both totals. One TiB equals 1,024 GiB.</p>
<p>For positive capacities, x ÷ y ≤ 16 means y ≥ x ÷ 16. With 8 TiB of data and 512 GiB of metadata, 8,192 ÷ 512 = 16. Increasing data to 12 TiB gives 24. The new minimum is 768 GiB, a shortfall of 256 GiB.</p>
<p>Check every node separately. A cluster average can conceal an undersized node. This is a planning exercise based on a VMware Virtual Edition example. Verify the supported disk counts, sizes and provisioning mode for your exact release. Do not size the AWS S3 data tier with this formula.</p>
<p>Ratio reference — Cohesity, <cite>Resilient and Scalable File Service on VMware vSAN with Cohesity</cite>, table 9. For release-specific limits, open the Virtual Edition setup guide in IBM’s featured documents. Access may require an IBM ID.</p></details>
"""

TOOLS = {
    "sizing": ("Data and metadata sizing", "Check one virtual node against the preferred ratio x/y ≤ 16. Start with 8 TiB of data and 512 GiB of metadata. Increase the data to 12 TiB and find the smallest metadata allocation that restores the ratio.", SIZING, ("setup", "placement", "ready")),
    "fragments": ("Erasure-coding fragment calculator", "Adjust the stripe and the amount of data. Take two fragments offline, then a third. Find the point where recovery becomes impossible.", FRAGMENTS, ("ec", "fault")),
    "storage": ("Storage domains and views", "A storage domain holds shared settings. A view exposes a named location within it, for example a Windows SMB share or an NFS export. Compare two views, create your own and test who can change a file.", DOMAINS, ("domains", "views")),
    "support": ("IBM or Cohesity?", "For IBM Storage Defender Data Protect covered by IBM, start with IBM Support or the first contact in your contract. IBM can engage Cohesity for installation issues when needed. A direct Cohesity agreement covers its own entitled products.", SUPPORT, ("ibm", "plugins", "cohesity"))
}


def practice(slug, overview=False):
    title, summary, html, sources = TOOLS[slug]
    links = "".join(f'<li><a href="{escape(REFERENCES[k][1])}">{escape(REFERENCES[k][0])}</a></li>' for k in sources)
    layout = 'split' if overview else 'in-lesson'
    return f"""<section class="tool {layout}" id="{slug}" aria-labelledby="{slug}-title">
    <div><p class="ibm-kicker">Academy simulation</p><h2 id="{slug}-title">{escape(title)}</h2>
    <p>{escape(summary)}</p><p class="hint">Optional practice. All changes reset when you leave this page.</p></div>
    <div>{html}<ul class="sources">{links}</ul></div></section>"""


def shortcuts(slugs):
    items = {"sizing":"Disk ratio calculator", "fragments":"Fragment calculator", "storage":"Domains and views", "support":"Support guide"}
    return ''.join(f'<a href="#{k}">{items[k]} ↓</a>' for k in slugs)
