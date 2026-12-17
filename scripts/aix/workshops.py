"""Static text alternatives for the optional AIX visual and prompt activities."""
from html import escape as e

WORKSHOPS = {
    "compatibility": (
        "Separate the frame from the guest",
        "Read an installed level from a sample guest. Decide whether it clears the Power11 processor-mode threshold.",
        ("Frame", "The chassis identifies the S1122. The installed AIX guest has its own name."),
        ("PowerVM", "PowerVM presents the configured processor mode. The OS level alone cannot confirm the active mode."),
        ("AIX guest", "Compare 7300-03-01 with the processor map. Check the I/O and firmware requirements separately.")),
    "management": (
        "Trace the management connection",
        "Practise a handover prompt on an administrator’s AIX workstation. The two links serve different purposes.",
        ("Operator", "The operator can sign in to the HMC over the administration network."),
        ("Link down", "The HMC cannot reach the service processor. Its cable ends at an unassigned switch port."),
        ("Rechecked", "After the network team restores the port, match the connected frame in the HMC to the inventory label JHB-01.")),
    "capacity": (
        "Look inside a shared partition",
        "Compare four virtual processors with two units of entitlement, then convert the memory reading to GiB.",
        ("4 VPs", "Four virtual processors allow concurrent dispatch. Each column represents one VP. They share physical capacity."),
        ("2.00 PU", "Half of each column represents an average 0.50 PU per VP. Actual dispatch varies with demand."),
        ("Memory", "Each of the eight blocks stands for 2 GiB of assigned memory. The model illustrates logical capacity, independent of DIMM layout.")),
    "paths": (
        "Break one path at a time",
        "Trace two virtual Fibre Channel routes to one disk. Each test starts after the other route has been restored.",
        ("Both up", "Two VIOS instances and separate fabrics present JHB-07 as one device, hdisk1."),
        ("Lose A", "The route through VIOS A and fscsi0 fails. Only fscsi1 through VIOS B carries I/O."),
        ("Lose B", "Restore A first. When VIOS B is lost, fscsi1 fails and fscsi0 is the remaining path.")),
    "install": (
        "Identify the boot target",
        "Two 100 GB volumes are visible in a maintenance guest. Reconcile the current mapping without writing to either disk.",
        ("Inventory", "The storage owner maps hdisk0 to retained JHB-08 and hdisk1 to empty JHB-07. The caddies represent logical devices."),
        ("Protect data", "Keep hdisk0 out of the write set. Its appvg membership is a warning even when the device appears first."),
        ("Verify ID", "Only JHB-07 is authorised here. A disk without a volume group may still contain valuable data.")),
    "validation": (
        "Follow a packet off the subnet",
        "Separate local link state from reachability. The monitoring destination is 198.51.100.9, outside the local /24.",
        ("Local link", "The guest has an address on 192.0.2.0/24. The interface is up."),
        ("No route", "The broken segment shows a missing route in the guest. Check the routing table before investigating the switch."),
        ("Retest", "After an authorised correction, confirm a default route via 192.0.2.1. Test the actual monitoring service separately.")),
    "recovery": (
        "Check what the backup covers",
        "Follow rootvg and appvg into separate recovery copies. Find the gap between the last recoverable order and the 14:00 outage.",
        ("Two groups", "Orders are in appvg. The operating system is in rootvg."),
        ("OS only", "A mksysb image covers rootvg. The application group needs its own consistent data and log protection."),
        ("Data copy", "With the separate application backup, the last recoverable order is at 13:44. The RPO allows ten minutes of loss.")),
    "handover": (
        "Reserve time for rollback",
        "Each block is five minutes before 22:00 SAST. Build the reserve backwards from the end of the window.",
        ("Buffer", "Hold five minutes for contingency. The last block starts at 21:55."),
        ("Verify", "Reserve another fifteen minutes to verify service and notify owners. Verification starts at 21:40."),
        ("Switch back", "Allow twenty-five more minutes for the switch. With a failed test and no new writes, act by 21:15.")),
}


def directory(root):
    links = ''.join(f'<li><a href="{root}{slug}/#workshop" data-activity="{slug}"><span>{n:02}</span>{e(data[0])}<small></small></a></li>'
                    for n, (slug, data) in enumerate(WORKSHOPS.items(), 1))
    return f"""<section class="split" id="workshops">
    <div class="copy"><p class="ibm-kicker">Interactive practice</p><h2>3D &amp; KornShell</h2>
    <p>Rotate a model, follow a fault and type commands at a simulated AIX prompt. Each optional exercise takes about five minutes.
    Try one independently or alongside its lesson.</p><p id="workshop-count" class="meta"></p></div>
    <ol class="workshop-list">{links}</ol></section>"""


def workshop(slug):
    title, goal, *states = WORKSHOPS[slug]
    buttons = ''.join(f'<button type="button" data-stage="{i}" aria-pressed="{str(i == 0).lower()}">{e(label)}</button>'
                      for i, (label, _) in enumerate(states))
    notes = ''.join(f'<p data-note="{i}">{e(desc)}</p>' for i, (_, desc) in enumerate(states))
    return f"""<section id="workshop" class="screen" aria-labelledby="workshop-title">
    <p class="ibm-kicker">Optional practice &nbsp; / &nbsp; 3D + KornShell</p>
    <h2 id="workshop-title">{e(title)}</h2><p class="goal">{e(goal)}</p>
    <div class="bench"><div class="model">
      <div class="viewport" data-view="waiting">
        <canvas aria-hidden="true"></canvas><div class="tags" aria-hidden="true"></div>
        <div class="alternative"><strong>Model summary</strong><p role="status"></p></div>
        <div class="scene-id" aria-hidden="true">POWER11 &nbsp; / &nbsp; <span></span></div>
        <div class="camera" hidden>
          <button type="button" id="motion">Pause</button>
          <button type="button" id="left" aria-label="Rotate left">↶</button>
          <button type="button" id="right" aria-label="Rotate right">↷</button>
          <button type="button" id="home-view">Reset view</button>
        </div>
      </div>
      <div class="stages" role="group" aria-label="Model state">{buttons}</div>
      <div class="explanation" aria-live="polite">{notes}</div>
      <p class="meta" id="render-info">Conceptual model. The three states are described in text.</p>
    </div>
    <div class="shell">
      <div class="term-head"><h3>KornShell practice</h3><span id="step"></span></div>
      <p class="meta">Simulated ksh · Selected commands only · Use fictional values.</p>
      <p id="task" aria-live="polite"></p><p id="return-state" role="status"></p>
      <div class="terminal">
        <div id="transcript" role="log" aria-label="Practice transcript" tabindex="0"></div>
        <form id="console" autocomplete="off">
          <label for="line" id="prompt">$</label><input type="text" id="line" maxlength="96"
            aria-label="KornShell command or response" aria-describedby="task" spellcheck="false"
            autocomplete="off" autocorrect="off" autocapitalize="off" enterkeyhint="go" dir="ltr">
          <button type="submit">Run ↵</button>
        </form>
      </div>
      <p id="coach" role="status"></p>
      <div class="support"><button id="hint" type="button" aria-expanded="false" aria-controls="example">Show example</button>
      <button id="restart" type="button">Restart exercise</button></div>
      <div id="example" hidden><code></code><button type="button" id="insert">Insert</button></div>
    </div></div>
    <p class="meta">Practice only. Output is abbreviated. Your input stays on this page. Only completion is saved.
    <a href="https://www.ibm.com/docs/en/aix/7.2.0?topic=r-read-command">IBM read command</a> ·
    <a href="https://www.ibm.com/docs/en/aix/7.2.0?topic=shell-korn-posix-built-in-commands">KornShell built-ins</a></p>
    </section>"""
