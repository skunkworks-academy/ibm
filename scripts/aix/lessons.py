"""Original Academy exercises. Entries contain synthetic evidence, never live commands."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Lesson:
    slug: str
    title: str
    goal: str
    minutes: int
    notes: list
    task: str
    evidence: list
    # Label, choices, zero-based answer, coaching. Numeric fields use a scalar target.
    fields: list
    checks: list
    reading: list


LESSONS = [
    Lesson(
        "compatibility", "Verify platform compatibility",
        "Choose a compatible management console, VIOS release and AIX maintenance level for a specific Power11 partition.", 30,
        [
            ("Start with the machine type and model",
             "The Johannesburg distribution centre has a Power S1122 (9824-22A). A new logical partition (LPAR) will run the dispatch service. A logical partition is an isolated operating system environment on the server. Here it uses only virtual I/O. Record the machine type, firmware, installed adapters, intended processor mode and I/O ownership before opening a support map."),
            ("Read three different answers",
             "IBM’s system map tells you whether the model can run the release. For S1122 at Technology Level (TL) 3, the virtual-only map starts at 7300-03-00 while the all-I/O map starts at 7300-03-01. The processor map then asks which instruction set the guest can use. Power11 mode starts at AIX 7.3 TL3 Service Pack (SP) 1, written 7300-03-01. SP0 on this TL requires Power10 mode. A lower mode can limit features and affect mobility planning."),
            ("Choose an operating baseline",
             "The Hardware Management Console (HMC) manages the server. Power11 starts at HMC V11R1M1110. Later firmware can raise the requirement. Check the firmware release notes and every managing console. Check the Virtual I/O Server (VIOS) map separately, including the final maintenance digits. Run IBM’s Fix Level Recommendation Tool (FLRT), review support dates, fixes, device and application dependencies, then record a dated recommendation. A base level alone cannot approve the change."),
        ],
        "The change requests Power11 mode. Select the only candidates that clear these three historical compatibility checks. The next step is a current FLRT and firmware review.",
        [("Check", "Extract from the change pack"), ("HMC", "The training firmware requires V11R1M1110 or later."),
         ("AIX media", "Both TL3 images are available. The partition owns no physical I/O."),
         ("VIOS map", "4.1.1.0 is unsupported on this model. 4.1.1.10 is listed as supported.")],
        [
            ("Console", ["V10R1M1010", "V11R1M1110"], 1, "Use the Power11 console floor and recheck the exact firmware pairing."),
            ("AIX image for Power11 mode", ["7300-03-00", "7300-02-04", "7300-03-01"], 2, "The TL3 SP0 image can run in a lower mode. SP1 adds Power11 mode."),
            ("VIOS candidate", ["4.1.1.10", "4.1.1.0"], 0, "Compare the complete level with the S1122 VIOS map."),
        ],
        [
            ("A physical adapter is assigned directly to the client. Which evidence must you revisit?",
             ["Only the backup report", "The all-I/O map and adapter requirements", "Only the virtual-only map"], 1,
             "Direct ownership changes the device requirements. Check the all-I/O map and adapter support."),
            ("Which record justifies a production baseline?",
             ["A dated model, mode, device and fix review with application sign-off", "A successful activation", "A list of major OS versions"], 0,
             "Activation leaves device support, maintenance and application compatibility unproven."),
        ], ["machine", "processor", "virtual", "all", "vmap", "console", "flrt"],
    ),
    Lesson(
        "management", "Bring the frame under management",
        "Trace a cabling fault and establish a reliable management path before creating partitions.", 25,
        [
            ("Separate three networks",
             "The HMC manages the frame through its service processor. Operators reach the HMC over a controlled administration network. The dispatch service uses a separate production network. Draw each route with its own endpoints and owner. A reply from the HMC web interface proves only the second route."),
            ("Check the physical handover",
             "Use IBM’s model-specific installation procedure and qualified personnel for rack, power and safety work. Reconcile the chassis label with the change record. Trace both power supplies to independent feeds, label the management, Ethernet and Fibre Channel ports and check health events. Two cords on one distribution unit still share one failure point."),
            ("Establish a known starting state",
             "Configure the HMC name, addresses, name service and time source. Restrict access by role. Connect the managed system, verify its identity and state, then compare activated PowerVM features and available processor and memory resources against the design. Save console configuration and managed-system profile data separately. Resolve service events before activation."),
        ],
        "The HMC web page loads, but the new frame is disconnected. Inspect the handover notes. Decide where to start and what else prevents acceptance.",
        [("Observation", "Evidence"), ("Web console", "Named administrator can sign in."),
         ("Management link", "Service processor patch lead ends at an unassigned switch port."),
         ("Power", "PSU A and PSU B both terminate on distribution unit A.")],
        [
            ("First fault to trace", ["Guest gateway", "Service processor link and switch assignment", "AIX filesystem"], 1,
             "No guest is required for the HMC to discover the frame. Trace the physical management segment."),
            ("Power acceptance", ["Request independent feeds and verify the labels", "Accept two cords as redundant"], 0,
             "Loss of unit A would remove both supplies. Refer the feed change to the facilities team."),
        ],
        [
            ("Which result confirms the intended frame is under management?",
             ["The operator can open the HMC login page", "A storage switch is reachable", "The matching system serial is connected and healthy in the HMC"], 2,
             "Match the serial and managed state before assigning any resources."),
            ("Which item would you retain alongside a console backup?",
             ["The managed-system partition profiles", "A password in the worksheet", "Just the HMC address"], 0,
             "Recovery requires the partition definitions as well as console settings. Keep credentials in the approved vault."),
        ], ["machine", "console", "partition"],
    ),
    Lesson(
        "capacity", "Size the AIX partition",
        "Translate workload targets into virtual processors, entitlement, memory and boot storage.", 35,
        [
            ("Budget for the whole frame",
             "PowerVM shares processor capacity across partitions. A processing unit (PU) represents the capacity of one physical core. Entitlement is the guaranteed share. Virtual processors (VPs) bound simultaneous dispatch. Four VPs at 2.0 PU provide 0.50 PU per VP on average. An uncapped partition may borrow spare cycles subject to pool capacity, weight and its VP limit. A capped partition stays within entitlement."),
            ("Check the envelope before performance",
             "For this shared AIX profile, allow at least 0.05 PU per VP and at most 1 PU per VP. Reserve capacity for both VIOS partitions and platform overhead before allocating guests. The AIX 7.3 Quick Start guide calls for 4 GB memory and 20 GB physical disk for a typical installation. Allow additional space for paging, updates, logs and growth. Size application storage separately from the root volume group (rootvg)."),
            ("Create the profile in the HMC",
             "Select the managed system under System resources, choose Create partitions and select AIX. Set a unique name and ID, processor mode, sharing policy, minimum, desired and maximum CPU and memory, and the virtual slots. Save the profile. Compare desired values with current availability and verify actual allocations again after activation. Size a real workload from measured peaks and response times."),
        ],
        "Build the desired profile for AIX-PROD-01. Use the dispatch team’s exact targets. Try 0.10 PU first and inspect the constraint, then correct your design.",
        [("Resource", "Dispatch requirement"), ("Parallel work", "4 virtual processors"),
         ("Sustained capacity", "Half a processing unit per VP"), ("Memory", "16 GB, with 24 GB available after reserves"),
         ("Boot storage", "100 GB on one separate boot volume")],
        [
            ("Virtual processors", 4, None, "Match the four parallel workers."),
            ("Entitlement (PU)", 2, None, "Multiply the desired VP count by the planned share of 0.50."),
            ("Memory (GB)", 16, None, "Allocate the dispatch working set. Leave the remaining 8 GB free."),
            ("Boot disk (GB)", 100, None, "Use the approved rootvg volume size. Application storage is separate."),
        ],
        [
            ("For four VPs, what is the lower entitlement bound in this example?",
             ["0.05 PU", "0.20 PU", "2.00 PU"], 1, "Four times 0.05 gives 0.20 PU. The workload itself needs 2.00 PU."),
            ("A capped guest has four VPs and 2 PU. What limits sustained CPU consumption?",
             ["Four cores because four VPs are visible", "The size of the boot disk", "The 2 PU entitlement"], 2,
             "The cap constrains aggregate capacity. VP count controls concurrent dispatch."),
        ], ["quick", "release", "cpu", "partition", "lparstat"],
    ),
    Lesson(
        "paths", "Design two independent I/O paths",
        "Find a shared failure point across two VIOS partitions and prove that either storage path can survive alone.", 35,
        [
            ("Give each VIOS a job and a budget",
             "A Virtual I/O Server owns physical adapters and supplies virtual I/O to clients. Verify PowerVM activation and the VIOS support map. Create each VIOS with its own boot storage and appropriate adapters. IBM’s creation guidance lists 4 GB of memory for POWER9 and later, a 30 GB root disk and 0.05 PU minimum. It recommends 2 PU. Allow enough capacity on either survivor for the full measured failover load, updates and growth."),
            ("Follow one disk end to end",
             "With virtual SCSI (vSCSI), VIOS maps a backing device to a client adapter. With N_Port ID Virtualisation (NPIV), each client virtual Fibre Channel port presents its own worldwide port name (WWPN) through a VIOS server adapter and physical port. Zone the client identities on the storage area network (SAN) and map the same logical unit (LUN) on the array. AIX multipath I/O (MPIO) sees multiple routes to one disk. Reconcile unique identifiers before counting disks."),
            ("Test both directions",
             "Record client and server slots, physical ports, fabric and target controller for each path. Separate adapters, VIOS instances and fabrics. Check supported path software. During an authorised rehearsal, observe I/O and latency through each single failure, restore the path and prove recovery before the next test. For Ethernet, carry the approved VLAN through the virtual switch and redundant Shared Ethernet Adapter (SEA) uplinks. Test network failover separately."),
        ],
        "Path A is fixed. Build path B to the same boot LUN, then simulate one outage at a time. A layout passes when either VIOS or either fabric can be lost without losing all access.",
        [("Element", "Fixed path A"), ("Client", "AIX-PROD-01 / vFC slot 11"), ("Server", "VIOS A / port A"),
         ("SAN", "Fabric A / target A"), ("Boot device", "LUN JHB-07")],
        [
            ("Second server and port", ["VIOS A / port A", "VIOS B / port B"], 1, "Both clients would lose access if VIOS A stopped."),
            ("Second fabric and target", ["Fabric A / target A", "Fabric B / target B"], 1, "A shared fabric can remove both paths at once."),
            ("Second storage mapping", ["JHB-07", "JHB-08"], 0, "MPIO needs another path to the same device. A different LUN is a different disk."),
        ],
        [
            ("In this NPIV design, where is the disk recognised and managed by MPIO?",
             ["On the HMC", "In the AIX client", "Only on the Ethernet bridge"], 1,
             "The VIOS transports the Fibre Channel traffic. AIX owns the disk paths."),
            ("The disk survives loss of VIOS A. What remains to test?",
             ["Restore A, test the other path, then verify network failover", "Remove both paths together", "Assume the VLAN is resilient"], 0,
             "Recovery in one direction gives no evidence for the opposite path or the Ethernet design."),
        ], ["vios", "vmap", "npiv", "redundancy"],
    ),
    Lesson(
        "install", "Choose the correct boot volume",
        "Prepare a Base Operating System installation and reject a plausible but destructive target.", 30,
        [
            ("Choose the installation source",
             "For a single LPAR, trusted physical or virtual optical media can supply the Base Operating System (BOS). For a repeatable network build, define the client and its network in Network Installation Management (NIM). For an rte installation allocate a compatible Shared Product Object Tree (SPOT) for the boot environment and an lpp_source for installable software. Verify image provenance and checksums. A clone of an existing rootvg needs a different recovery plan."),
            ("Stop at disk selection",
             "Confirm the change window, rollback owner and recovery evidence. Limit presentation to the approved boot device if the storage design permits. Activate the saved profile, open the console and select the correct install device in System Management Services (SMS). For NIM, confirm client, server, gateway and adapter settings. At the BOS prompt reconcile the location, size and unique storage identity with the SAN record. Stop if any identifier is missing or inconsistent."),
            ("Control the overwrite",
             "New and Complete Overwrite destroys the selected disk’s contents. Use it only on a confirmed, authorised target. Review the install summary, language, console, disk list and licence terms before proceeding. Follow the installation prompts, switch back to the installed boot device and confirm a clean start. If a disk is missing, trace client slot, VIOS pairing, port login, zoning, masking and driver support before retrying. Never substitute a visible data disk."),
        ],
        "The change authorises a new NIM rte build on empty JHB-07 only. The storage owner has reconciled these unique identities. Both disks have the same size. Choose the resources and target, then decide how to handle a changed map.",
        [("Installer name", "Reconciled inventory"), ("hdisk0", "100 GB · JHB-08 · retained dispatch data"),
         ("hdisk1", "100 GB · JHB-07 · empty boot volume"), ("NIM", "Reachability verified. Matching resources available.")],
        [
            ("NIM resources", ["SPOT only", "SPOT and lpp_source", "Application volume backup"], 1,
             "An rte network installation needs both its boot environment and software source."),
            ("Authorised target", ["hdisk1 / JHB-07", "hdisk0 / JHB-08", "Both disks"], 0,
             "The signed mapping identifies JHB-07. Size and discovery order are ambiguous."),
            ("If the target ID changes before confirmation", ["Trust the device number", "Proceed by size", "Stop and reconcile the mapping"], 2,
             "Changing device identity invalidates the overwrite authorisation."),
        ],
        [
            ("The target is absent from BOS. What comes first?",
             ["Trace the path from the client through the fabric and array", "Use the first visible 100 GB disk", "Extend rootvg"], 0,
             "Diagnose presentation and boot support before touching the retained data."),
            ("After installation the installer starts again. Which setting needs review?",
             ["NTP source", "Normal boot list and attached installation media", "User shell"], 1,
             "Boot the installed volume and verify its identity before any repeated install."),
        ], ["bos", "overwrite", "nim", "quick"],
    ),
    Lesson(
        "validation", "Read the first boot evidence",
        "Compare AIX command output with the approved design and distinguish a missing route from a storage fault.", 35,
        [
            ("Establish a baseline",
             "In the configuration assistant set the hostname, address, subnet mask, gateway, Domain Name System (DNS) resolvers, time zone and Network Time Protocol (NTP) source. Retain console access while testing the administration path. Create named accounts, verify Secure Shell access, size paging space and mount the required filesystems. Apply approved maintenance, follow restart instructions and record the resulting level."),
            ("Read the output in pairs",
             "Use oslevel -s for the reported TL and SP, then review fileset and interim fix evidence against the baseline. Compare lparstat -i with the intended profile. realmem is reported in KB, so divide by 1,048,576 for GiB. Use lspv for disk membership, lsvg for volume groups, df -g for mounted filesystem utilisation and lspath for path state. A visible disk can be running with degraded redundancy."),
            ("Localise the failure",
             "An interface marked UP establishes neither a route off-subnet nor working DNS. Check the route to the required peer, then test an approved service by address and by name. Compare time with the approved source. Review errpt by timestamp and resource against the change window. Trace recurring path errors to the matching virtual adapter and SAN route. Verify Resource Monitoring and Control (RMC) connectivity with the HMC before relying on dynamic partition operations."),
        ],
        "These are shortened, simulated results. The design requires 16 GiB, two paths to the boot disk and an off-subnet monitoring server via the default gateway. Interpret the three findings.",
        [("Read-only command", "Illustrative result"), ("oslevel -s", "7300-04-02-2633"),
         ("lparstat -i", "Online VPs 4 · entitled capacity 2.00"), ("lsattr -El sys0 -a realmem", "realmem 16777216 … Kbytes"),
         ("lspv", "hdisk1 → rootvg · hdisk2 → appvg"), ("lsvg", "rootvg · appvg"),
         ("df -g", "/ 32% used · /dispatch 18% used"), ("lspath -l hdisk1", "Enabled hdisk1 fscsi0 / Failed hdisk1 fscsi1"),
         ("ifconfig -a", "en0 UP · 192.0.2.24/24"), ("netstat -rn", "Only 192.0.2.0/24 and loopback routes"),
         ("errpt", "New path error on fscsi1 during boot")],
        [
            ("Assigned memory", ["16 MiB", "16 GiB", "160 GiB"], 1, "Divide 16,777,216 KB by 1,048,576 to compare GiB."),
            ("First storage investigation", ["Expand /dispatch", "Accept because rootvg mounted", "Trace fscsi1 through VIOS and the SAN"], 2,
             "The second path failed. Associate the error timestamp with that adapter and revalidate both paths."),
            ("Why is 198.51.100.9 unreachable by address?", ["No matching or default route", "The DNS suffix is missing", "The boot volume is too small"], 0,
             "The destination is outside 192.0.2.0/24. Validate the approved gateway and routing, then retest DNS separately."),
        ],
        [
            ("What would confirm the current CPU allocation?",
             ["The saved profile name", "lparstat -i on the running guest", "df -g"], 1,
             "The active allocation can differ from a saved profile after a dynamic change."),
            ("The application works but a dynamic memory change is unavailable. What should you check?",
             ["The colour of the link LED", "The rootvg name", "The HMC to LPAR RMC connection and capabilities"], 2,
             "RMC health is a distinct management requirement. A reachable application cannot verify it."),
        ], ["commands", "lparstat", "rmc", "npiv"],
    ),
    Lesson(
        "recovery", "Prove recovery before cutover",
        "Separate operating system recovery from application recovery and judge a rehearsal against service objectives.", 25,
        [
            ("Secure the operating baseline",
             "Check software maintenance entitlement, update access and approved fixes against IBM advisories. Restrict privileged roles, validate named remote access through the administration network and retain a tested console recovery route. Review unnecessary services and account policies. Send events to the central log service and test an alert through to its on-call recipient."),
            ("Match each backup to a failure",
             "A mksysb image covers the root volume group. Review excluded files, mounted filesystems and raw data separately. Protect other volume groups with a suitable method such as savevg, plus application-consistent backups and required transaction logs. Retain HMC configuration, partition profiles, VIOS configuration, mappings and recovery media. Protect copies off the source system and verify access under the recovery role."),
            ("Measure a restore",
             "Restore into an isolated environment to avoid duplicate host identities or accidental production writes. Boot the recovered OS, restore data to an agreed consistency point, verify transaction counts and run an application test. Recovery time objective (RTO) limits elapsed outage. Recovery point objective (RPO) limits acceptable data loss measured in time. A successful backup job alone answers neither question."),
        ],
        "The recovery exercise starts at 14:00. Compare the last recoverable transaction with the failure time, then compare service restoration with the targets. Identify the missing protection in the original design.",
        [("Record", "Rehearsal evidence"), ("Targets", "RTO 45 min · RPO 10 min"),
         ("Original plan", "Nightly mksysb only · orders live in appvg"),
         ("Rehearsal with separate data backup", "Last recoverable order 13:44 · service verified 14:38")],
        [
            ("Additional protection", ["A second copy of rootvg only", "Consistent appvg data and transaction logs", "A profile export only"], 1,
             "Orders are outside rootvg. Protect the application’s data and the logs needed for recovery."),
            ("Recovery duration (minutes)", 38, None, "Measure from 14:00 to service verification at 14:38."),
            ("Data loss window (minutes)", 16, None, "Measure from 13:44 to the simulated failure at 14:00."),
            ("Acceptance", ["Both met", "RTO missed only", "RPO missed only"], 2,
             "The restore took 38 minutes but lost 16 minutes of transactions. Improve log protection and repeat the test."),
        ],
        [
            ("Which evidence best demonstrates monitoring readiness?",
             ["An alert acknowledged by the on-call team", "A running log daemon alone", "A configured recipient field"], 0,
             "A test event verifies collection, routing and ownership together."),
            ("Why isolate a restore rehearsal?",
             ["To skip application checks", "To protect production identities and data during validation", "To replace the backup schedule"], 1,
             "A restored host can reuse the original identity or try to write to live services."),
        ], ["backup", "security", "flrt"],
    ),
    Lesson(
        "handover", "Make the go or rollback decision",
        "Calculate the latest safe decision time and select a recovery route that preserves the authoritative data.", 25,
        [
            ("Agree the decision rule before starting",
             "Name the decision owner, time zone, maintenance deadline and measurable stop conditions. Reserve time to revert, verify service and communicate. Subtract that reserve from the end of the window. An unresolved critical error, an ambiguous disk identity or an unproven restore can stop a change earlier."),
            ("Identify the last safe state",
             "For a new build with no previous guest, isolate the failed partition, preserve diagnostic evidence and correct the build or restore an approved image. For a replacement before any new writes, the service owner can keep traffic on the verified previous environment. Once new writes exist, freeze or fence writers under the application runbook. Have the data owner reconcile transactions and approve the authoritative copy before redirecting traffic. An OS restore cannot reconcile orders."),
            ("Close with evidence",
             "Verify restart, both I/O paths, routing, DNS, time, RMC, backup recovery and an end-to-end transaction. Compare response times with the accepted baseline. Record versions, resource differences, diagrams, incident references, owners and due dates. Obtain technical and business decisions separately. A failed change needs an incident and a verified recovery outcome, even if the previous service is healthy."),
        ],
        "This independent snapshot has a failed application test at 21:15 SAST. The old host remains verified and authoritative. No new writes have reached the replacement. Choose the decision deadline, immediate action and response if the write history changes.",
        [("Window", "Constraint"), ("End", "22:00 SAST"), ("Switch back", "25 minutes"),
         ("Verify and notify", "15 minutes plus 5 minutes contingency"), ("Service test", "One new order cannot be retrieved")],
        [
            ("Latest decision time", ["21:35", "21:15", "21:45"], 1, "Reserve 25 + 15 + 5 minutes. The entire 45-minute reserve starts at 21:15."),
            ("At the deadline with no new writes", ["Keep the old service active, isolate the replacement and verify", "Extend unilaterally", "Approve on boot success"], 0,
             "The acceptance test failed. Invoke the agreed rollback with the change owner and document the result."),
            ("If orders were written on the replacement", ["Switch back immediately", "Discard the new orders", "Control writes and reconcile both copies with the data owner"], 2,
             "An uncontrolled switch could lose or duplicate orders. Establish authority before resuming service."),
        ],
        [
            ("What if this were the first ever deployment with no old service?",
             ["Route traffic to the old host", "Isolate the failed build and use the approved rebuild or restore plan", "Close the change as successful"], 1,
             "A new installation may have no prior service to resume. Keep it isolated until the agreed checks pass."),
            ("Which record supports closure?",
             ["Only a clean console screenshot", "Only a successful restart", "Test evidence, outstanding risks, ownership and recorded decisions"], 2,
             "Technical evidence and accountable service acceptance make the handover usable."),
        ], ["backup", "security", "rmc"],
    ),
]


# Independent extensions for self-study or instructor-led discussion.
REHEARSALS = {
    "compatibility": (
        "The team finds an older TL3 SP0 image. Use both S1122 maps below to write a decision for virtual I/O today and direct I/O next month. Specify the mode, the change that invalidates your decision and the evidence still needed.",
        "With virtual I/O only, the TL3 SP0 base entry permits a Power10-mode candidate. It misses this project’s Power11-mode requirement. The all-I/O TL3 row also requires at least SP1. Select a maintained image meeting both requirements and recheck the adapter, firmware, VIOS and application together. File a dated FLRT report and the relevant map rows."),
    "management": (
        "Sketch the three network routes. The HMC can now see the frame, yet an administrator cannot reach the console by name. Access by its approved IP succeeds. Identify the first test and the route you would leave alone.",
        "Resolve the HMC name from the administrator’s network and compare the returned address with the approved inventory. Check the resolver and DNS record with the network owner. The service processor path already works. Preserve that path and retest name-based access after correction."),
    "capacity": (
        "After platform overhead, 8 PU and 56 GB remain for the project. Each of two VIOS partitions reserves 2 PU and 12 GB. Can you fit two copies of the planned AIX profile? Record the arithmetic on sheet 2 and propose an operating decision.",
        "After VIOS reservations, 4 PU and 32 GB remain. Two copies consume all of it. There is no unallocated margin for growth or another guest. Verify a single VIOS can handle peak traffic, measure the workload and agree a reserve before admitting the second guest."),
    "paths": (
        "Draw a failure matrix for both VIOS instances and both fabrics. Now assume both Ethernet uplinks go to the same switch. Which acceptance test can pass despite a single point of failure? Describe the extra proof you need.",
        "Losing A on either storage component leaves B. Losing B leaves A. Four passing storage tests do not exercise the common Ethernet switch. Trace the uplinks to independent switches and confirm VLAN continuity. Measure packet loss and application recovery under a controlled network failover."),
    "install": (
        "The installer restarts and the hdisk numbers swap. On sheet 2, outline the checks you need before confirming any write. Decide whether yesterday’s console screenshot is enough.",
        "Reconcile the newly visible device identity, location and paths with the array’s JHB-07 mapping and the approved change. Confirm the data LUN is excluded from the write set. Have a second operator verify the current summary. If identity cannot be established, stop and obtain new mapping evidence."),
    "validation": (
        "After the gateway is corrected, the monitoring service works by numeric address but fails by name. The path error also recurs. Split the escalation into two tickets and specify the evidence and retest for each.",
        "Send the name, expected address, resolver response and successful IP test to the DNS owner. Send the affected device, fscsi1 path, timestamps and matching VIOS and fabric identifiers to storage operations. Retest by name and verify both paths with working I/O after correction. Record both results on sheet 3."),
    "recovery": (
        "A second rehearsal recovers through 13:55, but service returns at 14:48 after the same 14:00 failure. Calculate both margins on sheet 4. What should the next rehearsal measure?",
        "A five-minute data loss window beats the ten-minute target by five minutes. A 48-minute outage exceeds the time target by three. Measure provisioning, OS start, data restore, log replay and application validation separately. Improve the slowest stage without dropping integrity checks, then repeat."),
    "handover": (
        "At 21:12 the application team adds ten minutes to the rollback estimate. Recalculate the deadline and write a short incident update for the service owner. Include the decision, reason and next check.",
        "The reserve is now 55 minutes. The revised deadline was 21:05. Escalate immediately because the remaining window is seven minutes short. An example update is ‘Cutover paused after order retrieval failed. The previous service remains authoritative. The recovery estimate exceeds the window by seven minutes. We are verifying order integrity with the service owner now.’"),
}
