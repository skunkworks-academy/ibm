"""Print-first deployment worksheet. Never collect identifying change data online."""
from html import escape as e


def tasks(title, *items):
    checks = ''.join(f'<label><input type="checkbox"><span>{e(item)}</span></label>' for item in items)
    return f'<section><h3>{e(title)}</h3>{checks}</section>'


def lines(*labels):
    return '<div class="write">' + ''.join(f'<div>{e(label)}</div>' for label in labels) + '</div>'


def grid(head, rows):
    headers = ''.join(f'<th scope="col">{e(x)}</th>' for x in head)
    body = ''.join('<tr>' + ''.join(f'<td>{e(cell)}</td>' for cell in row) + '</tr>' for row in rows)
    return f'<table><thead><tr>{headers}</tr></thead><tbody>{body}</tbody></table>'


def sheet(number, title, body):
    return f"""<article class="sheet">
    <p class="ibm-kicker">Skunkworks Academy · SKA-AIX-101 &nbsp; / &nbsp; {number} of 4</p>
    <h2>{title}</h2>{body}
    <p class="paperfoot">Power11 · AIX 7.3 &nbsp; / &nbsp; Training template · Complete identifiers on an approved copy.</p></article>"""


def checklist():
    start = """<div class="screen introcopy"><p class="ibm-kicker">SKA-AIX-101 / Field worksheet</p>
    <h1>Deployment checklist</h1><p>Print all four A4 sheets or choose Save as PDF. Mark completed items here or on paper.
    Ticks last only for this page visit. Record names, asset IDs, decisions and evidence references on a controlled copy.
    Keep credentials and real configuration details out of the browser.</p>
    <p>Adapt the sample values to your own approved design. Mark exceptions with an owner and reason.
    This worksheet cannot approve a change. For a clean print, use A4 portrait, 100% scale and turn off browser headers and footers.</p>
    <div class="ibm-actions"><button type="button" id="print" class="cds--btn cds--btn--primary">Print or save PDF</button>
    <a href="/aix-power11/" class="cds--btn cds--btn--tertiary">Return to course</a></div>
    <p role="status" id="ticks"></p></div>"""
    plan = sheet(1, "Before the change",
        lines("Project / change reference", "Engineer / reviewer", "Model / serial", "LPAR name / ID",
              "Deployment date / time zone", "Window / change owner") +
        tasks("01  Pre-deployment planning",
              "Check server inventory, AIX and PowerVM licences, activation, maintenance and update access.",
              "Record model, I/O ownership, processor mode, firmware, HMC, VIOS, AIX TL/SP and adapter support.",
              "Compare IBM maps with current FLRT and firmware guidance. Retain dated evidence and application approval.",
              "Agree resource, storage, VLAN, DNS, time, backup and availability requirements with their owners.",
              "Approve scope, access, recovery targets, stop conditions, fallback plan and window before work.") +
        lines("Compatibility evidence / date", "Decision owner / escalation route") +
        tasks("02  Physical installation",
              "Have qualified staff verify rack, environmental limits, independent supplies and power-on procedure.",
              "Label and trace service processor, production Ethernet, Fibre Channel and redundant paths.",
              "Verify serial, hardware inventory, firmware, system health and unresolved service events.") +
        tasks("03  Hardware Management Console",
              "Validate every managing HMC against firmware. Check hostname, IP, DNS, time and restricted access.",
              "Connect the expected managed system. Verify identity, state, activated capacity and free resources.",
              "Back up HMC configuration and managed-system profiles. Confirm recovery access.") +
        lines("Firmware / HMC level", "Console backup reference", "AIX level / processor mode", "VIOS levels / evidence"))
    build = sheet(2, "Partition and storage design",
        tasks("04  PowerVM and VIOS",
              "Verify entitlement. Allocate each VIOS CPU, memory, root disk and adapters for the failover load.",
              "Install supported levels. Document virtual SCSI or NPIV client/server slots and physical uplinks.",
              "Verify virtual Ethernet, bridging, VLANs and redundancy. Save VIOS configuration and backups.") +
        tasks("05  AIX logical partition",
              "Set name, ID, AIX type, processor compatibility mode and sharing policy.",
              "Check minimum, desired and maximum allocations against available resources and reserves.",
              "Assign virtual storage and Ethernet, set boot options, save the profile and compare active values.") +
        '<h3>Resource allocation · replace examples with approved figures</h3>' +
        grid(["Resource", "Example", "Planned", "Actual"], [(k,v,"","") for k,v in (
            ("Virtual processors","4"), ("Entitlement","2.00 PU"), ("Memory","16 GB"), ("Boot volume","100 GB"),
            ("Virtual Ethernet","2 adapters"), ("VIOS","2 instances"), ("Application disks","Per workload"))]) +
        tasks("06  Storage configuration",
              "Separate rootvg and application volumes. Verify boot support, unique device IDs and LUN mappings.",
              "Confirm port login, zoning, masking and supported MPIO. Reconcile every path to the target.",
              "Compare disk identity with the approved target. Stop if the identity or overwrite authority is unclear.") +
        lines("Boot LUN / unique ID", "Application volumes", "Path A / VIOS / fabric / target", "Path B / VIOS / fabric / target",
              "VLAN / bridge reference", "Profile / mapping record"))
    verify = sheet(3, "Installation and first boot",
        tasks("07  Install AIX",
              "Verify trusted image and checksum, matching media or NIM resources, network access and console.",
              "Activate the intended profile, boot the installer and independently verify disk identity and rollback.",
              "Review BOS settings, destructive scope and licence terms. Complete installation and boot from disk.") +
        tasks("08  Initial operating system configuration",
              "Configure hostname, address, mask, gateway, DNS, time zone and NTP. Test connectivity by IP and name.",
              "Verify named administrators, SSH, filesystems, mounts and paging. Review services and security settings.",
              "Apply approved fixes, restart as required and compare the resulting OS level with the baseline.") +
        '<h3>09  System validation · attach dated, sanitised results</h3>' +
        grid(["Read-only command", "Evidence to compare", "Result / reference"], [
            ("oslevel -s", "Approved TL and SP", ""), ("lparstat -i", "VPs, entitlement, memory", ""),
            ("lsattr -El sys0 -a realmem", "Memory in KB", ""), ("lspv", "Disk and VG membership", ""),
            ("lsvg", "Expected volume groups", ""), ("df -g", "Mounts and free space", ""),
            ("lspath", "Expected paths and states", ""), ("ifconfig -a", "Addresses and interfaces", ""),
            ("netstat -rn", "Required routes", ""), ("errpt", "New or unresolved errors", "")]) +
        tasks("Service checks",
              "Confirm RMC for dynamic operations, restart, paths under single failure, restored redundancy and alerts.",
              "Verify application start and a sample transaction. Record latency and outstanding errors.") +
        lines("Test result / baseline reference", "Exceptions / incident reference"))
    handover = sheet(4, "Recovery and acceptance",
        tasks("10  Security and backup",
              "Verify advisory review, account policies, privileged access, logging, monitoring and alert delivery.",
              "Verify an initial mksysb plus separate application data and log protection. Confirm schedules and owners.",
              "Rehearse an isolated restore. Record integrity, elapsed time and last recoverable transaction.") +
        '<h3>Rollback decision · complete the plan before work starts</h3>' +
        lines("RTO / RPO targets and results", "Recovery copy / restore evidence", "Stop conditions / decision owner",
              "Window end minus rollback, tests and buffer", "Last safe state / authoritative data", "Decision time / communications owner") +
        tasks("If a stop condition occurs",
              "Pause the change, notify the owner and preserve logs. Isolate a failed new build for approved recovery.",
              "If any new writes exist, control writers and reconcile with the data owner before switching service.",
              "Follow the authorised plan. Verify service, integrity, monitoring and user access. Record the outcome.") +
        tasks("11  Production readiness and handover",
              "Attach inventory, versions, mappings, configuration, baseline and recovery references to the change.",
              "Agree responsibilities, support contacts, monitoring and backup schedules. Assign remaining issues.",
              "Record technical and service decisions. Communicate the result and close under the change procedure.") +
        tasks("Final acceptance · record exceptions below",
              "Hardware, firmware, HMC, PowerVM, VIOS and LPAR match the approved design.",
              "Storage, AIX boot, networking, security, recovery and service validation passed.",
              "Technical acceptance and production approval recorded by authorised owners.") +
        lines("Engineer / date", "Technical reviewer / date", "Production approver / date", "Outcome · passed / failed / pending",
              "Notes / action owner / due date", "Deployment complete · yes / no"))
    return start + plan + build + verify + handover
