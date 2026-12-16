"""Optional, independent AWS practice for the depot case. No AWS account required."""
from html import escape

IBM = "https://www.ibm.com/docs/en/storage-defender/base?topic="
AWS = "https://docs.aws.amazon.com/"
CLOUD_REFS = {
    "ready": ("IBM Storage Ready Node model specifications", "https://www.ibm.com/support/pages/ibm-storage-defender-data-protect-ibm-storage-ready-nodes-requirements-0"),
    "setup": ("IBM setup guides by edition and release", "https://www.ibm.com/support/pages/featured-documents-ibm-storage-defender-0"),
    "ngce": ("IBM Data Management Service User’s Guide, AWS NGCE node requirements and profiles, p. 186 (PDF)", "https://www.ibm.com/docs/en/SSDR5G6_prod/pdf/b_isd_guide.pdf#page=186"),
    "services": ("IBM guidance on AWS services and limits", IBM+"service-aws-services-utilized"),
    "bucket": ("IBM requirements for the S3 bucket", IBM+"service-creating-s3-bucket"),
    "deploy": ("IBM deployment procedure for AWS NGCE", IBM+"service-creating-aws-ngce-cluster"),
    "quota": ("AWS On-Demand vCPU quotas", AWS+"AWSEC2/latest/UserGuide/ec2-on-demand-instances.html"),
    "compute": ("AWS EC2 launch errors", AWS+"AWSEC2/latest/UserGuide/troubleshooting-launch.html"),
    "ssm": ("AWS Systems Manager endpoint requirements", AWS+"systems-manager/latest/userguide/setup-create-vpc.html"),
    "stack": ("AWS CloudFormation troubleshooting", AWS+"AWSCloudFormation/latest/UserGuide/troubleshooting.html"),
    "denied": ("AWS S3 access errors", AWS+"AmazonS3/latest/userguide/troubleshoot-403-errors.html")
}

# The exercise uses the Intel examples in IBM's AWS NGCE configuration table.
PROFILES = [
    ("Entry", "m6i.2xlarge", 8, 32, "Small trial"),
    ("Core", "m6i.4xlarge", 16, 64, "General purpose"),
    ("Archive", "m6i.4xlarge", 16, 64, "Long retention"),
    ("Performance", "m6i.8xlarge", 32, 128, "High throughput")
]

# Each incident has a symptom, three decisions, the correct index and the
# evidence that would demonstrate a repair.
CASES = [
    ("Launch refused", "The quota is 64 Standard vCPUs and 24 are already in use. The job requests three Core nodes. EC2 reports a vCPU limit.",
     ["Increase the S3 bucket quota", "Request at least 72 total Standard vCPUs in this Region", "Move the job to a different subnet in the same Region"], 1,
     "Three Core nodes need 48 vCPUs. Only 40 remain. Confirm the applied quota or an approved reduction in existing usage before retrying."),
    ("Capacity unavailable", "The quota covers the request. EC2 reports InsufficientInstanceCapacity for the selected Availability Zone.",
     ["Request a larger quota", "Add metadata disks", "Check availability and retry later or review a supported placement"], 2,
     "A quota permits consumption but cannot reserve physical capacity. Check the instance offering, subnet and dependencies before moving the whole plan. Confirm all intended instances launch."),
    ("Stack rolled back", "CloudFormation reports ROLLBACK_COMPLETE. The earliest failed resource event says the deployment identity could not create the required role.",
     ["Compare that action and identity with the release policy and organisational controls", "Start a second identical stack immediately", "Change the bucket storage class"], 0,
     "Read the first causal stack event and its resource ID. Ask the IAM owner to correct only the required permissions. Reconcile partial resources before retrying and verify that the role and stack complete."),
    ("Running but unregistered", "The EC2 instances are running. Systems Manager shows no managed nodes. A private endpoint name fails to resolve from the subnet.",
     ["Increase EBS capacity", "Verify private DNS, outbound HTTPS, endpoints, agent and instance role", "Open inbound access from the public internet"], 1,
     "SSM Agent initiates the connection. Check DNS and the route to the required regional endpoints, including TCP 443 on the endpoint side. Verify that each expected node reports online."),
    ("Tier write denied", "Data tiering receives S3 AccessDenied. The bucket exists and the network path is working.",
     ["Make the bucket public", "Replace the EC2 instance type", "Identify the calling principal, denied action, resource and effective policies"], 2,
     "Check identity, bucket and endpoint policies and applicable organisation controls. Include key permissions if relevant. Keep access private. Verify a permitted test write and recovery with the intended identity."),
    ("Recovery rehearsal", "A job reports success. The restored dispatch file opens, but its last entry is 45 minutes older than the agreed recovery point. The permitted age is 30 minutes.",
     ["Record a missed objective and investigate the last usable point", "Accept the recovery because the file opens", "Count the restore duration as the data age"], 0,
     "The recovered data misses the age target by 15 minutes. Check timestamps, schedules and failed jobs. Repeat recovery to an isolated target and obtain the application owner’s acceptance.")
]


def incident(index, case):
    title, symptom, answers, correct, explanation = case
    options = ''.join(f'<label class="choice"><input type="radio" name="decision" value="{i}" required>{escape(answer)}</label>'
                      for i, answer in enumerate(answers))
    return f"""<form class="aws-case" data-right="{correct}">
    <fieldset><legend>{index:02} / {escape(title)}</legend>
    <p>{escape(symptom)}</p>{options}</fieldset>
    <button class="cds--btn cds--btn--primary">Check decision</button>
    <p class="receipt" role="status"></p>
    <p class="case-proof" hidden>{escape(explanation)}</p></form>"""


def aws_content():
    options = ''.join(f'<option data-cpu="{cpu}" data-ram="{ram}" data-instance="{instance}" value="{name}"'
                      + (' selected' if name=="Core" else '') + f'>{name} · {purpose}</option>'
                      for name, instance, cpu, ram, purpose in PROFILES)
    return f"""
    <p class="ibm-kicker">Optional lab / 35 minutes / SKA-DP-101</p>
    <h1>Deploy and troubleshoot Data Protect on AWS</h1>
    <p class="ibm-lead">The depot wants a second recovery location for its dispatch records. A three-node design looks affordable, but the deployment is short of compute capacity. Find the constraint before the change window.</p>
    <p>This browser simulation covers IBM Storage Defender Data Protect Next-Gen Cloud Edition (NGCE) on Amazon Web Services (AWS). No resources are created, no credentials are requested and no cloud charges are incurred. Results here reset on reload and do not change the eight core lesson scores.</p>
    <nav class="jumps" aria-label="On this page"><a href="#services">Service map ↓</a><a href="#plan">Plan a cluster ↓</a><a href="#implement">Implementation ↓</a><a href="#incidents">Six incidents ↓</a><a href="#references">References ↓</a></nav>
    <section id="services"><h2>Follow the deployment and data paths</h2>
    <p>Hosting the cluster in AWS, protecting an AWS workload and sending a copy to an external target are three separate design decisions. For a source workload, also verify support for its type and recovery method in the software matrix.</p>
    <dl class="aws-map">
      <div><dt>1 · Identity and provisioning</dt><dd>IBM Data Management Service (DMS) starts the deployment. AWS Identity and Access Management (IAM) determines which actions are permitted. AWS CloudFormation coordinates infrastructure changes. Its stack events link a failed action to a resource.</dd></div>
      <div><dt>2 · Network and management</dt><dd>A Virtual Private Cloud (VPC), subnet and security groups connect the nodes. Confirm address space, DNS resolution, time synchronisation and the required service paths. AWS Systems Manager (SSM) needs a working agent, permissions and outbound connectivity.</dd></div>
      <div><dt>3 · Compute and local storage</dt><dd>Amazon EC2 instances run the nodes. Amazon Elastic Block Store (EBS) volumes provide boot, metadata and cache storage for these profiles. Check volume type, attachment limits, capacity, throughput and IOPS against the selected profile.</dd></div>
      <div><dt>4 · Protected data</dt><dd>Amazon S3 Standard holds the tiered data. Use a dedicated bucket for the deployment. IBM recommends the same Region. Review the S3 VPC endpoint, transfer costs and policies. Keep the bucket private and avoid unapproved lifecycle changes.</dd></div>
    </dl></section>
    <section class="tool in-lesson" id="plan"><h2>Will three Core nodes fit?</h2>
    <p>Start with a regional Standard On-Demand quota of 64 vCPUs and 24 in use. Keep the Core profile and repair the proposal. Then compare Entry and Performance. Each example uses the Intel option from IBM’s NGCE guide. Check the available profiles for your release.</p>
    <form id="aws-plan" class="practice" autocomplete="off">
      <div class="tool-fields">
        <label>Node profile<select id="aws-profile" class="sk-input">{options}</select></label>
        <label>Production nodes<input id="aws-nodes" class="sk-input" type="number" min="1" max="12" value="3" required></label>
        <label>vCPU quota<input id="aws-quota" class="sk-input" type="number" min="0" max="999999" value="64" required></label>
        <label>vCPUs already used<input id="aws-used" class="sk-input" type="number" min="0" max="999999" value="24" required></label>
        <label>Data bucket<select id="aws-bucket" class="sk-input"><option value="shared">Shared with reports</option><option value="local">Dedicated, same Region</option><option value="remote">Dedicated, other Region</option></select></label>
        <label>SSM reachability<select id="aws-ssm" class="sk-input"><option value="pending">Unverified</option><option value="ready">Verified</option></select></label>
      </div>
      <p class="hint">This lab accepts 1–12 nodes and whole vCPU counts from 0 to 999999. The input range is a simulation limit. Estimate the node demand in one Region and quota family. Allow separately for other resources and future growth.</p>
      <div class="presets"><button type="button" id="aws-reset">Reset proposal</button></div>
      <div id="aws-estimate">
        <dl class="metrics">
          <div><dt>EC2 type per node</dt><dd id="aws-type"></dd></div>
          <div><dt>CPU and memory per node</dt><dd id="aws-spec"></dd></div>
          <div><dt>New vCPUs</dt><dd id="aws-demand"></dd></div>
          <div><dt>Total quota needed</dt><dd id="aws-total"></dd></div>
        </dl>
      </div>
      <div id="aws-outcome" class="verdict" role="status"></div>
    </form>
    <details><summary>Compare your plan with a worked solution</summary>
      <p>Three Core nodes use 3 × 16 = 48 vCPUs. Adding 24 existing vCPUs brings demand to 72. The original quota is short by 8. Try 80 as a hypothetical approved quota, verify SSM and select a dedicated same-Region bucket. That leaves 8 vCPUs spare.</p>
      <p>Core and Archive can have the same CPU and RAM but different storage profiles. Selecting a smaller profile solely to satisfy a quota may leave the workload undersized. EC2 quota is neither a capacity reservation nor a measure of usable backup space.</p>
    </details></section>
    <section id="implement"><h2>Implement with a recovery test in mind</h2>
    <div class="prose">
      <h3>Confirm the design</h3><p>Record the release, supported Region, Availability Zone, workload, retention, recovery objectives, cost owner and data-location approval. IBM specifies at least three production nodes for this NGCE workflow. A single-node demonstration has no node redundancy. Three nodes in one zone still share a zone-level risk.</p>
      <h3>Prepare the account</h3><p>Review the IBM policy for the deployed version with the IAM owner. Use approved access and secret handling. Check regional EC2 quotas, EBS headroom, available subnet addresses and instance availability. Validate required cross-node rules, approved outbound paths, DNS and Network Time Protocol (NTP). Test SSM connectivity independently of S3.</p>
      <h3>Submit the change</h3><p>In DMS, open Settings and Data Platform for Cloud. Start an AWS deployment and verify the account and Region. Select the approved VPC, zone, security group and subnet. Choose Next Generation, the reviewed profile and node count. Confirm the dedicated bucket, DNS, time sources and encryption decision before provisioning. IBM’s documented workflow fixes cluster-level encryption at creation.</p>
      <h3>Prove recovery</h3><p>Match DMS tasks to CloudFormation events. Check node health and S3 tiering, protect a synthetic file and restore it to an isolated destination. Compare its contents, timestamp and elapsed recovery time with the agreed objectives. Monitor latency, failures, quota headroom and spend. Preserve the job ID and redacted evidence for support. Reconcile any partial resources before an approved retry.</p>
    </div></section>
    <section id="incidents"><h2>Diagnose six incidents</h2><p>Choose the best next action for each case. Correct a decision to reveal the evidence needed to close the incident.</p>
    <p class="objective" id="aws-score" role="status">0 of {len(CASES)} incidents resolved</p>
    {''.join(incident(i, case) for i, case in enumerate(CASES,1))}
    <button type="button" id="aws-retry" class="cds--btn cds--btn--tertiary">Restart incidents</button>
    </section>"""
