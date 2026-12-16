"""Original Academy case studies. Each tuple is a section or a formative check."""

LESSONS = [
    dict(
        slug="footprint", title="Choose a deployment", time=20,
        goal="Match a workload to a deployment model and find the failure that several nodes could share.",
        hook="At 05:30 a depot in Johannesburg prints the first dispatch list. If its virtualisation host fails, the team still needs yesterday’s delivery records. Where would you put the recovery copies?",
        sections=[
            ("Trace a recovery backwards",
             "Start with what the shift supervisor must open. A recoverable dispatch record needs an accessible restore point, a working destination and permission to use both. A completed backup is only one link in that chain.",
             "IBM Storage Defender Data Protect groups nodes into a cluster. Nodes contribute resources to the service. The local management interface exposes cluster operations. IBM Storage Defender Data Management Service (DMS) can manage connected clusters centrally. Establish which interface you are looking at before treating an empty inventory as a fault."),
            ("Separate the failure domains",
             "A failure domain is a set of resources that can disappear together. Four virtual machines on one host have four operating systems and one host failure domain. Draw the power, switching and storage dependencies as well. Two separate hosts can still rely on the same datastore.",
             "For our fictional depot, the virtual estate is being replaced. The service owner requires a separate hardware estate, data at the depot and access during a wide-area network outage. Existing approved rack space and independent power feeds make a physical deployment a good fit."),
            ("Can 64 GB replace 128 GB?",
             "Identify the platform and exact model first. IBM lists the R6625XL 5888-D1E with 16, 32, 48 or 64 TB of storage and the R760XL 5888-D2L with 96 or 192 TB. Both examples specify two 16-core processors and 128 GB of memory per server. A 64 TB storage option says nothing about RAM. Substituting 64 GB would depart from those published configurations.",
             "The AWS NGCE Core example instead uses 16 vCPUs and 64 GB per node. For a virtual appliance, use the Virtual Edition setup guide for the hypervisor, release and single-node or clustered topology. Check the allowed minimum and maximum node count, vCPU and RAM reservations, disk counts, controller and per-disk bounds. An installation that boots with less RAM does not establish support."),
            ("Where is the capacity ceiling?",
             "A 3 × 64 TB hardware example has 192 TB of listed storage before protection and reserves. This figure cannot predict the volume of source data you can protect. Account for workload change, recovery history, metadata, fault tolerance, maintenance and growth. Check the supported scale for the release before adding nodes.",
             "Use the Ready Node specifications for IBM models and the third-party hardware matrix for other servers. The software matrix addresses compatibility. For Virtual Edition, record the exact setup guide revision and compare every node with the profile. If a required limit is absent, confirm it with IBM before accepting the design."),
            ("Compare alternatives on evidence",
             "With IBM Storage Ready Nodes, verify the model, rack, cooling, power, storage and network ports. With a supported Virtual Edition, check the hypervisor, reserved resources, disk settings and placement rules before importing a virtual appliance. Anti-affinity spreads guests across hosts. It cannot repair a shared storage dependency.",
             "For a supported AWS cloud deployment, review region, account permissions, network routes, quotas and the object storage tier. Confirm where the restore must run and how data will reach it. In each model, verify the exact release, entitlement and support matrix before accepting terms or ordering equipment.")
        ],
        example="Draw a line through the WAN link on a copy of the design. A cloud copy might survive the event yet be unreachable by the depot. A second independent copy may still be useful for a different event, such as loss of the building.",
        lab="Place two protection services",
        prompt="Select the depot architecture. Then place three virtual nodes for a separate test branch on hosts A, B and C. Only one virtual node may be lost if a single host fails. The branch has independent storage paths.",
        fields=[("estate","Depot platform",["AWS only","Dedicated Ready Nodes","Guests on the retiring host"]),*[(f"vm{i}",f"Branch virtual node {i} host",["A","B","C"]) for i in range(1,4)]],
        action="Test host loss", reflect="Which dependency could still stop the branch if all three hosts remain healthy?",
        debrief="A common switch, power circuit or identity service can still interrupt recovery. Ask its owner for a maintenance or failure test that isolates that dependency.",
        checks=[
            ("All backup guests use the same datastore. Which event tests the biggest shared assumption?",["A guest restart","Loss of that datastore","A user password reset"],1,"The datastore can remove all guests at once. Count failure domains separately from guest instances."),
            ("What establishes that the depot can work through a WAN outage?",["A successful restore to an approved local destination with the WAN dependency removed in a rehearsal","A cloud inventory screen","An appliance invoice"],0,"Test the complete path in an isolated rehearsal, including access and the application owner’s acceptance."),
            ("A working local cluster is absent from the central inventory. What deserves investigation first?",["Disk geometry","The print queue","DMS association and organisation scope"],2,"DMS visibility depends on association and access. Missing inventory alone does not demonstrate missing data.")
        ], refs=["product","guides","ready","setup","ngce","deploy","nodes","hardware","software"]),
    dict(
        slug="capacity", title="Size the protection plan", time=30,
        goal="Translate recovery requirements into a capacity estimate and explain the limits of that estimate.",
        hook="The storage quote says 96 TiB. The operations team promises 14 days of recovery history. Before accepting either number, find out what consumes space.",
        sections=[
            ("Ask two different time questions",
             "The recovery point objective (RPO) limits how much recent work the business can afford to lose. The recovery time objective (RTO) limits the delay before the service is usable again. A 30-minute RPO does not mean a restore must take 30 minutes. A frequent schedule can still miss the RPO when jobs fail.",
             "Identify the source objects, group those that share a recovery requirement and apply a policy that specifies frequency and retention. Check successful, usable points against the objective. A policy describes intent. Evidence comes from job history and recovery tests."),
            ("Follow the space",
             "Raw capacity counts installed storage. A storage domain groups capacity with storage settings. A view can expose a file namespace to authorised clients. The backup policy governs the recovery history of the protected objects. Increasing a share quota alone does not create additional physical space.",
             "Replication keeps multiple copies. Erasure coding distributes data and parity fragments, trading overhead against reconstruction work. Actual usable space depends on the supported topology, resilience settings, metadata, spare space and workload. Do not assume a fixed saving from compression or deduplication."),
            ("Budget for retention",
             "For this exercise only, halve raw space for two copies and then reserve 25% of that result. Use one initial full copy plus one distinct daily change set for each subsequent day. This simple model excludes metadata and assumes no data reduction. Use measured changes and supported sizing tools for a proposal.",
             "Encryption requires recoverable keys. A retention lock such as DataLock may restrict deletion even by an administrator. Check authority, duration, clock health and expiry behaviour before enabling a lock. Space pressure is a poor reason to discover that a copy cannot be removed.")
        ],
        example="With 80 TiB raw, two copies leave a theoretical 40 TiB. Keeping a quarter free gives a 30 TiB working budget. A 20 TiB baseline and four later changes of 3 TiB require 32 TiB. The five-day plan exceeds the budget by 2 TiB.",
        lab="Find the retention limit",
        prompt="Model four 24 TiB nodes with two copies and a 25% reserve. The first point uses 22 TiB. Each later day adds 1 TiB. Try a 14-day policy, then find the longest whole-day retention that fits. Keep the reserve intact.",
        fields=[("days","Retention including day one","number"),("budget","Working budget in TiB","number")],
        action="Calculate usage",reflect="Why might a policy that just fits this model still fail next month?",
        debrief="A bulk import can increase the change rate. Metadata or a rebuild can also consume space. Maintain headroom, measure the slope and alert before operational limits are reached.",
        checks=[
            ("The last usable point is two hours old. Which objective is directly at risk?",["RTO only","RPO","Neither until a restore starts"],1,"Point age measures potential data loss. Time a complete recovery separately for RTO."),
            ("A daily model retains seven points. How many changes follow the initial full copy?",["Seven","Eight","Six"],2,"The first day is already represented by the baseline. Subtract one from the number of days."),
            ("What needs approval before a long retention lock?",["Duration, affected copies, expiry and sustained capacity","A shorter display name","A preferred dashboard layout"],0,"A lock has operational consequences. Confirm ownership and space before committing to the retention period.")
        ],refs=["redbook","guides","product","capacity","support"]),
    dict(
        slug="network", title="Reserve the addresses", time=30,
        goal="Build a collision-free node, virtual IP and management address plan on two subnets.",
        hook="The supplier has reserved eight addresses for four nodes. An engineer says the rack needs twelve. Both counts make sense once you separate service traffic from hardware management.",
        sections=[
            ("Give each address a job",
             "A node address identifies one member on the cluster network. A virtual IP address (VIP) provides a service endpoint that can move between nodes. A dedicated management controller such as iDRAC gives an authorised operator an out-of-band path even when the host operating system is unavailable.",
             "In this four-node physical design, reserve one node address and one VIP per member plus one controller address per chassis. We place controllers on a separate restricted management subnet. Confirm actual counts, tagged networks and routing against the platform worksheet."),
            ("Check the boundaries",
             "An IPv4 /27 block contains 32 addresses. For 192.0.2.32/27 the network is .32, broadcast is .63 and ordinary hosts use .33 through .62. Once the gateway takes .33, that value cannot also be a node. An unused-looking IP may already be reserved for an offline device.",
             "Use the address authority to reserve ranges. Validate the VLAN, subnet mask, default gateway, routes to protected sources and required firewall flows. Test from the intended path. A successful probe from an administrator’s laptop can follow a different route."),
            ("Prove name and time services",
             "Domain Name System (DNS) records should return the planned service addresses. Confirm any reverse lookup requirements and check for stale records after a change. Network Time Protocol (NTP) keeps job times, audit records and certificate checks comparable across members.",
             "Test lookup and clock synchronisation on the cluster network. Record the resolver, the returned addresses, the time source and the observation time. A reachable gateway alone proves none of these dependencies.")
        ],
        example="Two ranges starting at .40 and .43 look different. With four addresses in each, .43 is the final address of the first range and the first of the second. Compare the entire ranges.",
        lab="Allocate twelve addresses",
        prompt="Use four consecutive addresses per group. Nodes and VIPs share 192.0.2.32/27 with gateway .33 and an existing reservation at .50. Controllers use 198.51.100.64/28 with gateway .65. Enter each first address in full. All three ranges must fit. Try overlapping ranges first.",
        fields=[("nodes","First node IP","192.0.2.36"),("vips","First VIP","192.0.2.39"),("oob","First controller IP","198.51.100.68")],
        action="Validate all ranges",reflect="What would you verify before using an address plan that passes the simulator?",
        debrief="Request reservations in the authoritative inventory. Confirm switch ports, VLANs and routes with the network owner and test DNS and NTP from the cluster segment. The simulator cannot detect devices on a real network.",
        checks=[
            ("Which endpoint is designed to move between cluster members?",["A virtual IP","A controller serial number","A rack position"],0,"VIPs provide service access independently of one node address. Hardware identity remains tied to the chassis."),
            ("A /28 block starts at .64. Which address is its broadcast?",[".78",".80",".79"],2,"Sixteen addresses run from .64 to .79 inclusive. The next network starts at .80."),
            ("DNS works on your laptop. Which evidence is still missing?",["A larger DNS cache","Lookup results from the intended cluster network","A second laptop on the same desk"],1,"The cluster may use a different resolver, firewall path or DNS view.")
        ],refs=["addresses","network","plan"]),
    dict(
        slug="readiness", title="Clear the readiness checks", time=35,
        goal="Reconcile a rack inventory with the discovered nodes and isolate a time-service fault before setup.",
        hook="Four chassis are powered on. Discovery returns four entries. One belongs to the neighbouring rack. A count alone is a poor reason to proceed.",
        sections=[
            ("Work from the approved inventory",
             "Before racking, check the model-specific installation instructions, rack load, power, airflow, rails and lifting requirements with the facilities team. Have qualified staff perform physical work. Record each chassis identifier, rack position, controller address, port label and upstream switch.",
             "Match redundant links to the design. Two cables ending on the same failed switch do not provide independent paths. Verify link state, VLAN membership and expected network settings on both sides before treating a missing member as a software fault."),
            ("Establish a known starting point",
             "Compare firmware, boot mode, controller settings and media checksums with the approved release instructions for that model. Use the supported installation method and verify the version reported by each node. Do not assume a discovered appliance is empty or available for reinitialisation.",
             "When ownership is unclear, stop and identify the equipment. A fresh install can destroy prior data. Obtain the correct change authority and recovery plan before any destructive operation. The Academy simulation never writes to a device."),
            ("Isolate a missing member",
             "Identify the expected serial number and check its port and network segment. For discovery that uses multicast, verify support on the intended network. If multicast is unavailable, follow the release-specific alternative instead of changing the wider network on guesswork.",
             "Check the gateway, DNS resolution and time synchronisation independently. A peer marked reachable can still be an unsuitable time source. Repeat the failed check after a correction and keep both readings with the change record.")
        ],
        example="If three members on VLAN 42 resolve the same name and a fourth on VLAN 24 cannot, start at the fourth port. Replacing the common DNS service risks disrupting all three working members.",
        lab="Reconcile the rack",
        prompt="Approved assets are J41, J42, J43 and J44 on VLAN 42. The discovery table and the clock probe show two independent faults. Choose the port correction, the time correction and the evidence required before handover.",
        table=[["Asset","Port","VLAN","Clock"],["J41","A1","42","Synced"],["J42","A2","42","No peer"],["J43","B1","42","Synced"],["J44","B2","24","Unknown"],["K17","B3","42","Synced"]],
        fields=[("port","Network change",["Accept K17 instead","Move B2 to approved VLAN 42","Move B3 to VLAN 24"]),("clock","Time service",["Repair J42’s path to the approved NTP peer","Change the DNS suffix on every node","Ignore J42"]),("proof","Release evidence",["Four discovery results","Exact J41–J44 inventory and four synced clocks","Four powered chassis"])],
        action="Rerun discovery",reflect="How would you avoid mistaking the neighbouring rack for your own during a future change?",
        debrief="Capture a serial-to-switch map before work starts. Compare it with discovery after every port move. Escalate unexplained devices to their owner without changing them.",
        checks=[
            ("A node contains data of unknown ownership. What should happen next?",["Initialise it to discover its size","Pause and verify its identity, owner and change authority","Add it and check later"],1,"Reinitialising can destroy existing data. Ownership and recovery approval come first."),
            ("Two cables share one upstream switch. What remains exposed?",["Failure of that switch","The spelling of the cluster name","The licence expiry date"],0,"Cable redundancy and switch redundancy cover different failure domains."),
            ("A host answers a network probe but its clock drifts. What should you inspect?",["The rack label","The daily retention count","NTP peer selection and synchronisation state"],2,"Reachability does not prove the client has accepted a time source.")
        ],refs=["nodes","discovery","network","hardware","software"]),
]
