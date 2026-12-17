"""Optional, self-contained incident bench for the Johannesburg depot."""

CHECKS = (
    ("The support check failed overnight. What can the shift lead report immediately?",
     ("All backups failed.", "One node reported a failed support check. Check job history separately.", "The vendor service is offline."),
     1, "The summary identifies the check and node. Use job history and recovery evidence to assess data protection independently."),
    ("A name resolves but the connection times out. Which finding specifically supports a firewall diagnosis?",
     ("An operator can open a website.", "The node has a private address.", "A deny record matches the node, destination, port and time."),
     2, "A timeout alone also fits routing trouble or an unavailable service. Correlate the actual flow with network records."),
    ("A proxy returns HTTP 407 before a secure session starts. Who should investigate first?",
     ("The proxy owner, to check the approved identity and authentication method.", "The storage team, to expand capacity.", "The certificate issuer, to replace the site certificate."),
     0, "The proxy is asking for authentication. Verify the supported proxy arrangement without sharing a password in a case."),
    ("After a time correction, what is the strongest evidence of recovery?",
     ("A green status on a peer.", "The original node passes the same check with certificate validation enabled.", "A successful backup alone."),
     1, "Retest on the affected node under the original security policy. Keep before and after evidence with the change record."),
    ("An approved isolated training network blocks support traffic. How should the incident end?",
     ("Report a pass because the denial is expected.", "Request unrestricted internet access.", "Keep the failed result and record the approved restriction, owner and support plan."),
     2, "A policy exception can explain the result. It cannot turn an untested connection into a pass. Check the supported offline procedure before proceeding."),
)


def connectivity_content(check):
    questions = ''.join(check(q, i) for i, q in enumerate(CHECKS, 1))
    return f"""<p class="ibm-kicker">Optional lab &nbsp; / &nbsp; 25 min</p>
    <h1>Troubleshoot a failed support check</h1>
    <p class="ibm-lead">At handover, the depot’s Data Protect operator sees a red check on one node. Inspect the evidence, choose a cause and decide what the next shift can safely do.</p>
    <nav class="jumps" aria-label="On this page"><a href="#inspect">Inspect checks ↓</a><a href="#guide">Troubleshooting guide ↓</a><a href="#knowledge">Knowledge checks ↓</a></nav>
    <section class="tool in-lesson" id="inspect"><h2>Inspect checks</h2>
    <p>Each ticket starts with the same symptom. Open the verbose output and find the first step that failed. Compare it with a peer or a second record before choosing a resolution.</p>
    <div class="practice" id="connection-lab">
      <div class="ticket-bar"><label>Incident<select class="sk-input" id="ticket" autocomplete="off"></select></label>
        <span id="ticket-count" role="status"></span></div>
      <div class="check-summary">
        <span>Node IP address &nbsp; <strong>10.0.1.3</strong></span>
        <div><strong>Support Site Connectivity Check</strong><strong id="check-status">Failed</strong></div>
        <span id="check-message">Check verbose output for more information.</span>
      </div>
      <button type="button" class="cds--btn cds--btn--tertiary" id="inspect-log" aria-expanded="false" aria-controls="investigation">Show verbose output</button>
      <div id="investigation" hidden>
        <pre id="trace" aria-label="Simulated verbose output"></pre>
        <form id="decision" autocomplete="off">
          <div class="tool-fields">
            <label>1. Likely cause<select id="cause" class="sk-input" required></select></label>
            <label>2. Next action<select id="remedy" class="sk-input" aria-describedby="plan-note" required></select></label>
          </div>
          <div id="plan-note" class="hint" aria-live="polite"></div>
          <button class="cds--btn cds--btn--primary">Apply and rerun →</button>
        </form>
        <div id="decision-result" class="verdict" role="status" tabindex="-1"></div>
        <pre id="retest" aria-label="Simulated rerun" hidden></pre>
        <div class="ibm-actions">
          <button type="button" class="cds--btn cds--btn--primary" id="next-ticket" hidden>Next incident →</button>
          <button type="button" class="cds--btn cds--btn--tertiary" id="replay-ticket">Retry incident</button>
        </div>
      </div>
      <p class="hint">Academy simulation · No network requests or configuration changes. The traces, host and responses are fictional. Ticket results last until you leave this page. Your eight core lessons are scored separately.</p>
    </div></section>
    <section id="guide"><h2>Read the failure in context</h2>
    <p>Here the simulated check uses an outbound HTTPS telemetry path on TCP 443. IBM documents different flows for telemetry, support access and updates. Confirm the actual destination, direction, protocol and release requirements before requesting a change. Never use the example address in a firewall rule.</p>
    <details><summary>DNS, routing and outbound policy</summary>
      <p>If the name lookup fails, compare the node’s Domain Name System (DNS) settings with a working peer on the same network. Confirm the approved resolver can answer for the required host. Repeat the lookup after correction.</p>
      <p>If the name resolves, check which route the node selected. A missing route needs a network configuration review. A timeout needs more evidence. Match the source, destination, time and port to a firewall decision. Request only the approved outbound flow when a deny conflicts with the design.</p>
    </details>
    <details><summary>Proxy, certificate trust and time</summary>
      <p>HTTP 407 means a proxy requires authentication. Verify that the release supports the configured method and that the proxy recognises the approved service identity. Keep secrets out of the ticket.</p>
      <p>For a Transport Layer Security (TLS) error, compare the clock with a trusted time source and the certificate’s validity window. If time is accurate, inspect the hostname and issuer chain with the security team. Correct the chain or approved trust configuration while keeping validation enabled.</p>
    </details>
    <details><summary>Service errors and intentional isolation</summary>
      <p>HTTP 503 means a responding service is unavailable. A gateway can also return it. Check the responder, compare another node and look for a service notice. Respect any retry delay. Escalate persistent failures with timestamps and request identifiers.</p>
      <p>An isolated lab may be working as designed. Verify the restriction with the owner and document its impact. Confirm how to transfer diagnostics securely and whether the failed check blocks the planned operation. Keep the actual result visible.</p>
    </details>
    <details><summary>Prepare a support handover</summary>
      <p>Record product and build, affected nodes, UTC time, check name, first failing step, peer comparison and business impact. Attach redacted before and after output, the approved change or exception and the next owner. Use the contracted support channel. Exclude passwords, tokens and customer data.</p>
      <p><strong>Example</strong> · Depot training node, 08:15 UTC. Name lookup succeeded. The network owner confirmed a matching deny after a policy change. The same node passed after the approved rule was restored. The operator will review backup jobs separately.</p>
    </details></section>
    <section id="knowledge"><h2>Knowledge checks</h2>
    <p>Answer all five questions. Review the explanations, then change any answer and check again.</p>
    <form id="connect-quiz" autocomplete="off">{questions}
      <div class="ibm-actions"><button class="cds--btn cds--btn--primary">Check answers →</button>
      <button type="reset" class="cds--btn cds--btn--tertiary">Reset answers</button></div>
      <p id="connect-score" class="receipt" role="status" tabindex="-1"></p>
    </form></section>"""
