"""Second shift in the fictional Johannesburg depot."""

OPERATIONS = [
    dict(
        slug="create", title="Build the cluster", time=30,
        goal="Select the intended members, validate the initial settings and prove which cluster you created.",
        hook="The network team has approved the depot ranges. A second team is staging identical equipment nearby. You have one change window and five visible devices.",
        sections=[
            ("Freeze the inputs",
             "Reconcile the approved serial numbers with discovery and check that each node is available for this build. Use the supported setup interface for the installed version. Where automatic discovery is unavailable, consult the documented manual network procedure. Do not guess which unlabelled node belongs to the project.",
             "Write the cluster identity separately from its DNS domain. IBM documents a maximum of 32 characters for the cluster name, using letters, digits and internal hyphens. A fully qualified service name also contains the domain. Putting dots into the short name mixes two different fields."),
            ("Review the configuration as a set",
             "Confirm the subnet mask, gateway, DNS and NTP values. Map each physical identifier to its assigned address. Check VIPs against the approved reservation. Where controller networking is configured separately, keep its gateway and mask distinct from those for the cluster.",
             "Compare the summary to the change record with a second operator before starting creation. Check release-specific licensing and administrative access requirements. Once creation starts, monitor the setup status. If a step stalls, preserve its reference and the last successful stage before deciding whether a retry is safe."),
            ("Establish a baseline",
             "When the management endpoint becomes available, follow the first-access and claim sequence for your release. Record the cluster identifier, version, member list and service address. Verify the expected interfaces and resolve commissioning alerts. A sign-in screen proves only that one endpoint responds.",
             "For consistent practice, this lesson uses a fixed, approved example independent of your previous lab. The four node addresses are .36–.39 and the VIPs are .44–.47. Both blocks are reserved in 192.0.2.32/27. The management controllers remain on their own network.")
        ],
        example="The request lists depot-jhb-01.depot.example. Enter depot-jhb-01 as the short name and depot.example as the domain. If DNS later returns an old VIP, compare the approved record with the resolver response before rebuilding anything.",
        lab="Commission JHB-01",
        prompt="Use the reserved name depot-jhb-01, domain depot.example, gateway 192.0.2.33 and the /27 cluster subnet. Select exactly J41 through J44. K17 is owned by another team. This dry run ends with a simulated setup receipt.",
        fields=[("short","Cluster short name","depot.jhb.01"),("domain","DNS domain","depot.example"),("gateway","Cluster gateway","198.51.100.65"),("mask","Subnet mask",["255.255.255.0","255.255.255.224","255.255.255.240"]),("members","Member inventory",["J41","J42","J43","J44","K17"],"multi")],
        action="Simulate creation",reflect="What would you keep if creation stopped after the membership stage?",
        debrief="Capture the setup reference, timestamp, inventory, configuration summary and failure stage. Keep secrets out of the record. Check which members already joined before proceeding with an approved recovery path.",
        checks=[
            ("Which value belongs in the short name field?",["-depot","depot.example","depot-02"],2,"A dot or a leading hyphen fails the short-name rules. Keep the domain in its own field."),
            ("The setup page stalls. Which action preserves diagnostic evidence?",["Record the last stage and verify state before retrying","Restart every node immediately","Create another cluster with the same addresses"],0,"A partial operation may have committed membership. Verify it before another change."),
            ("What best confirms you built the intended cluster?",["The page uses the expected colour","The identifier, member serials and assigned endpoints match the change record","Four lights are visible"],1,"An identity and inventory match is stronger evidence than a reachable page or an expected count.")
        ],refs=["create","plan","claim"]),
    dict(
        slug="operations", title="Investigate a recovery gap", time=35,
        goal="Separate central visibility from local protection health and measure recovery against two business targets.",
        hook="The central dashboard has no depot entry. Locally the last dispatch job failed, but the cluster reports healthy hardware. Which problem explains the risk to the next shift?",
        sections=[
            ("Choose the right interface",
             "Use the local Data Protect interface to inspect this cluster’s member health, capacity, protection runs and alerts. Where a supported command-line interface is available, use the matching read-only status and inventory commands from the installed release. Compare identifiers and timestamps across views before acting.",
             "A claim associates the cluster with Data Management. Confirm the intended organisation, cluster ID, authorised role and release-specific claim procedure. IBM describes a token-based path for Data Protect 7.1.1 and later. Keep any real claim material in the approved workflow. Never paste it into a training lab or ticket."),
            ("Follow one source object",
             "Find the dispatch source in its protection group. Check that its policy covers the intended object, that the schedule ran and that a recovery point exists for the object itself. A green summary for other workloads cannot prove the dispatch database is current.",
             "Record the time of the last usable point, the observation time and their time zone. Failed or running jobs do not reset point age. Investigate the failed source connection with its owner and rerun under the approved process. Verify the replacement point before clearing the exception."),
            ("Prove the restore",
             "Recover to an isolated, authorised destination. Ask the owner to validate a known dispatch record, its timestamp and application consistency. Record the start of the interruption and the moment the application becomes usable. Include validation time in the exercise.",
             "Remove temporary copies under the agreed disposal process. Keep only the approved recovery evidence. A rehearsal can meet the time target while returning data that is too old. Report those outcomes independently.")
        ],
        example="At 09:40 a valid point from 09:10 is 30 minutes old. If the objective is at most 30 minutes, that point just qualifies. A job that started at 09:35 and is still running adds no confirmed recovery point.",
        lab="Read the operator log",
        prompt="All times are SAST on the same day. A failure is declared at 06:00. The latest usable dispatch point must be at most 30 minutes old. Service must be usable within 45 minutes. The restore ends when the owner accepts the application. Calculate both elapsed times and choose the incident response.",
        table=[["SAST","Source","Observation"],["05:10","Dispatch","Point verified"],["05:40","Dispatch","Source unreachable"],["05:55","Payroll","Point verified"],["06:00","Dispatch","Interruption starts"],["06:27","Dispatch","Data copied"],["06:36","Dispatch","Owner accepts"]],
        fields=[("age","Point age at interruption in minutes","number"),("elapsed","Service recovery in minutes","number"),("decision","Operator action",["Close both targets as met","Investigate missed dispatch protection and verify a new point","Claim the cluster and close the data gap"])],
        action="Compare objectives",reflect="Why should the claim and the failed job remain separate work items?",
        debrief="The claim restores central visibility. It cannot recreate missed data. Close the visibility item after verifying inventory and the protection item after a usable new point and an owner review of the exposure.",
        checks=[
            ("Which result establishes a new recovery point?",["A scheduled start","A verified successful point for the affected object","A healthy switch"],1,"Object-level recovery evidence matters when a group includes several sources."),
            ("The local interface is healthy but DMS is empty. What should you compare?",["The cluster ID, organisation, access scope and claim state","The size of the largest backup","The restore destination path"],0,"Central inventory depends on association and visibility. Diagnose the local job separately."),
            ("Copying ends after 17 minutes. Validation needs 9 more. What is the measured interruption if copying began immediately?",["9 minutes","17 minutes","26 minutes"],2,"The service becomes usable after validation. Include both intervals.")
        ],refs=["claim","product","plugins","support"]),
    dict(
        slug="expand", title="Add a fifth node", time=30,
        goal="Check candidate eligibility, reserve new endpoints and verify membership after a simulated expansion.",
        hook="Daily imports have doubled. The forecast leaves ten days before the depot reaches its working limit. Three potential nodes are visible, but only one has a complete admission record.",
        sections=[
            ("Identify the constraint",
             "Compare consumption over several representative days. A retention change, a delayed expiry or an unusually large import can alter the slope. Check measured usable capacity, resource pressure and protection windows. A capacity expansion cannot repair a source permission failure.",
             "Estimate runway by dividing remaining working space by net daily growth. Use the same units and a positive growth rate. If 6 TiB remain and retained data grows by 0.5 TiB per day, the simple estimate is 12 days. Include hardware lead time and the change window."),
            ("Admit the right member",
             "Confirm the candidate is approved for this cluster, unassigned, healthy and compatible with the running release and resilience design. Record the model, firmware and licences. Reserve its node, VIP and controller addresses, verify switch configuration and prove the time source before starting.",
             "From the existing cluster’s authorised management interface, use the documented expansion workflow for your version. Select the verified candidate, map its reserved addresses and review the target cluster identity. Creating another cluster would leave two independent inventories."),
            ("Watch the transition",
             "Monitor the join operation. Compare the new serial list and node health with the baseline. Check capacity and any redistribution or rebuild status. Do not count raw disk additions as instantly usable space. Avoid starting another disruptive change while the service is still settling.",
             "Verify a representative protection run and service lookup. If the member never appears, record the operation reference, discovery state and network checks. Escalate partial joins through the supported process before attempting removal.")
        ],
        example="A node can have the right model and the wrong owner. A matching serial in the change request, an unassigned state and a compatible release must all be true at the same time.",
        lab="Approve an expansion",
        prompt="The depot currently uses .36–.39 for members, .44–.47 for VIPs and .68–.71 for controllers. Only the next address in each block is approved. Working space remaining is 5 TiB and net growth is 0.5 TiB per day. Use the existing cluster and plan the verification.",
        table=[["Candidate","Owner","Release","State"],["J45","Depot","Compatible","Free"],["J46","Depot","Unverified","Free"],["K17","Other","Compatible","In use"]],
        fields=[("candidate","New member",["J46","K17","J45"]),("newnode","Node address","192.0.2.39"),("newvip","Service VIP","192.0.2.47"),("newoob","Controller address","198.51.100.71"),("runway","Days before working limit","number"),("verify","Post-join evidence",["A fifth power light","Five expected members, stable health and a successful protection test","A new cluster name"])],
        action="Simulate node admission",reflect="A fifth member appears, but redistribution is still in progress. Can you start the upgrade?",
        debrief="Hold the upgrade. Confirm a stable baseline, resilience and completed post-join checks first. Otherwise you cannot reliably attribute new alerts to either change.",
        checks=[
            ("What distinguishes expansion from a fresh installation?",["A different administrator","A new DNS domain","Adding the candidate to the verified existing cluster"],2,"Check the target identity before confirmation. A second cluster cannot contribute membership to the first."),
            ("There are 8 TiB free and retained data grows by 2 TiB each day. What is the simple runway?",["Four days","Six days","Sixteen days"],0,"Divide remaining space by net daily growth. Actual growth may change."),
            ("The new node appears but protection fails. Which decision is defensible?",["Close because the member joined","Keep the change open and investigate the failed run","Immediately remove the new node"],1,"Membership alone cannot establish service health. Preserve evidence before another change.")
        ],refs=["capacity","addresses","hardware","support"]),
    dict(
        slug="upgrade", title="Control an upgrade", time=30,
        goal="Decide when to start an upgrade, monitor member versions and prove the service still works.",
        hook="The maintenance window closes at 23:00. An operator says the update is nondisruptive. The cluster has only just finished expanding. What would you need to know before agreeing?",
        sections=[
            ("Establish a go or hold decision",
             "Confirm the running build, supported upgrade path, compatibility, release notes and package provenance. Verify integrity against the supplied reference. Record a known-good recovery point, member health, open alerts, change authority and the support escalation path.",
             "IBM describes a cluster-managed update. Availability depends on whether the configuration can tolerate a node being unavailable. Confirm this before predicting impact. Agree a stop condition and an approved recovery procedure. Never assume a downgrade is supported."),
            ("Choose the delivery path",
             "For local administration, use Settings, then Software Update and the Upgrade tab. Select the authorised package through the supported upload flow, review the target and prechecks, and begin once authorised. For the Data Management route, check the requirement for a reachable web-hosted package.",
             "The workflow coordinates the remaining members after initiation. Observe the sequence instead of launching parallel updates on each member. Capture the operation identifier and timestamps. If progress stalls or an unexpected fault appears, preserve diagnostics and use the release-specific support procedure."),
            ("Close on evidence",
             "Compare the reported build across every expected member. Confirm service addresses, capacity, alerts, clock health and central visibility. Run a representative protection job and validate a recovery in the agreed isolated destination. Record any exceptions with an owner and deadline.",
             "Separate elapsed maintenance time from service interruption. A long rolling update can have little user impact, while a short update can interrupt a critical dependency. Report what you measured and keep the previous baseline available for comparison.")
        ],
        example="For a 70-minute window with 40 minutes of estimated update work, 20 minutes of verification and 15 minutes of contingency, the plan is five minutes short. Do not save time by dropping the recovery check.",
        lab="Run a maintenance window",
        prompt="The package and path are approved. The five members can tolerate one unavailable node after redistribution ends. Allow 55 minutes for the update, 20 for checks and 15 for contingency. Choose a safe window, one initiation method and the right response to mixed builds.",
        table=[["Window","Time left","State"],["A","100 min","Redistributing"],["B","80 min","Stable"],["C","95 min","Stable"]],
        fields=[("minutes","Total minutes required","number"),("window","Start window",["A","B","C"]),("start","Initiation",["Start on every member","Start one coordinated cluster update","Skip package checks"]),("mixed","Four members report target, one still updating",["Close the change","Restart the last member","Monitor progress and hold closure"])],
        action="Rehearse update",reflect="What is still missing if all five members show the target build but no restore has been attempted?",
        debrief="The version check proves installation. Recovery remains unverified. Keep the change open until a controlled recovery and application check succeed, or log an explicit exception with its accountable owner.",
        checks=[
            ("Which condition weakens an assurance of uninterrupted service?",["A long package name","The configuration cannot tolerate one unavailable node","The change record includes a test plan"],1,"Availability is conditional on resilience. Obtain an appropriate window and service-impact approval."),
            ("What does the central upgrade route require for package delivery?",["An accessible web server hosting the package","A copy on an operator’s disconnected laptop","A DNS alias alone"],0,"IBM distinguishes the central web-hosted package path from a direct local upload."),
            ("What supports closing the change?",["An upload progress bar at 100%","One member reports the new version","All expected versions, healthy services and verified protection and recovery"],2,"Check the service the business depends on as well as software versions.")
        ],refs=["upgrade","support","claim","guides","hardware","software"])
]
