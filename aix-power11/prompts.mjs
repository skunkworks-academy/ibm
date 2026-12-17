// A constrained dialogue. Only expected answers are recognised, never executed.
function command(scene, task, example, output, feedback, variants = []) {
  return {scene, task, example, output, feedback, variants};
}

function read(scene, name, label, value, task, feedback) {
  const prompt = label + ': ';
  const forms = [prompt, label + ':', label].flatMap(text => [
    "read " + name + "?'" + text + "'", 'read ' + name + '?"' + text + '"',
    "read '" + name + '?' + text + "'", 'read "' + name + '?' + text + '"',
  ]);
  return [
    command(scene, 'Use read to store a response in ' + name +
      '. Follow the variable name with ? and the quoted prompt “' + prompt + '”.', forms[0], '',
      'The shell now expects a value. Type the response alone.', forms.slice(1)),
    {...command(scene, task, value, '', feedback), prompt, name},
  ];
}

const pathQuery = 'lspath -l "$disk"';
const pathVariants = ['lspath -l $disk', 'lspath -l "${disk}"'];
export const exercises = {
  compatibility: [
    command(0, 'Print the guest node name using uname with its node-name flag.', 'uname -n',
      'aix-prod-01', 'This identifies the guest. Record the physical serial separately.'),
    command(1, 'Save the service-pack result from oslevel -s in level using command substitution. Omit spaces around =.',
      'level=$(oslevel -s)', '', 'The assignment captures standard output and displays nothing.'),
    command(2, 'Use print to expand the variable $level. Double quotes keep the value together.',
      'print "$level"', '7300-03-01-2520',
      'TL3 SP1 clears the mode threshold. The build suffix is illustrative. Verify the active mode separately.', ['print $level']),
  ],
  management: [
    command(0, 'Identify the workstation running this practice shell with uname.', 'uname -n',
      'admin01', 'The workstation is distinct from the console and the frame.'),
    ...read(1, 'frame', 'Frame ID', 'JHB-01', 'Enter the inventory label JHB-01 as the response.',
      'The variable holds the inventory label. It cannot establish connectivity.'),
    command(2, 'Print the word Inspect followed by a space and $frame inside double quotes.',
      'print "Inspect $frame"', vars => 'Inspect ' + vars.frame,
      'This prepares a handover note. Verify the serial and health in the HMC after the network repair.'),
  ],
  capacity: [
    command(0, 'Inspect the active partition configuration with the information flag of lparstat.', 'lparstat -i',
      'Online Virtual CPUs : 4\nEntitled Capacity   : 2.00', 'Four VPs share two processing units of entitlement.'),
    command(1, 'Read only the realmem attribute of sys0 using lsattr.', 'lsattr -El sys0 -a realmem',
      'realmem 16777216 Amount of usable physical memory in Kbytes False', 'The numeric attribute is expressed in KB.'),
    ...read(2, 'kb', 'Memory KB', '16777216', 'Enter only the numeric realmem value from the output.',
      'The shell now has the number of kilobytes assigned to this guest.'),
    command(2, 'Use print with arithmetic expansion. Divide kb by 1048576 to obtain GiB.',
      'print $((kb / 1048576))', vars => String(Math.floor(Number(vars.kb) / 1048576)),
      '16 GiB matches the planned allocation. Integer division is exact here.'),
  ],
  paths: [
    ...read(0, 'disk', 'Boot disk', 'hdisk1', 'Enter the device assigned to JHB-07, hdisk1.',
      'One device name can have multiple paths.'),
    command(0, 'List paths to the disk with lspath -l and the variable $disk.', pathQuery,
      vars => 'Enabled ' + vars.disk + ' fscsi0\nEnabled ' + vars.disk + ' fscsi1',
      'Both routes initially reach the same disk.', pathVariants),
    command(1, 'VIOS A is now offline. Use the status filter of lspath to list only failed paths.',
      'lspath -s failed', 'Failed hdisk1 fscsi0', 'The failed adapter is fscsi0. I/O survives through fscsi1.'),
    command(2, 'A has recovered and B is offline. Repeat the device query using $disk to compare both paths.', pathQuery,
      vars => 'Enabled ' + vars.disk + ' fscsi0\nFailed  ' + vars.disk + ' fscsi1',
      'The surviving route has changed. Restore redundancy and prove application I/O before acceptance.', pathVariants),
  ],
  install: [
    command(0, 'List physical volumes and their volume-group membership.', 'lspv',
      'hdisk0  00ab001122334455  appvg  active\nhdisk1  00ab005566778899  None',
      'Reconcile the identifiers with the approved inventory. Never select by size alone.'),
    ...read(1, 'boot', 'Target', 'hdisk1', 'Which device matches the approved JHB-07 in this snapshot?',
      'This selection leaves the retained application volume alone.'),
    command(2, 'Use print to display only the value of $boot.', 'print "$boot"', vars => vars.boot,
      'No installation was performed. A changed device mapping would require fresh verification.', ['print $boot']),
  ],
  validation: [
    command(0, 'Inspect all interfaces with ifconfig.', 'ifconfig -a',
      'en0: flags=1e0843<UP,BROADCAST,RUNNING,...>\n  inet 192.0.2.24 netmask 0xffffff00',
      'UP says little about off-subnet delivery.'),
    command(1, 'Display numeric routes using the combined routing and numeric flags of netstat.', 'netstat -rn',
      'Destination   Gateway      If\n192.0.2/24    192.0.2.24   en0\n127/8         127.0.0.1    lo0',
      'Neither a matching network nor a default route covers 198.51.100.9.', ['netstat -nr', 'netstat -r -n']),
    command(2, 'The network team has corrected the route in a second snapshot. Repeat your previous command.',
      'netstat -rn', 'Destination   Gateway      If\ndefault       192.0.2.1    en0\n192.0.2/24    192.0.2.24   en0\n127/8         127.0.0.1    lo0',
      'A candidate route now exists. Test the service by address, then by name.', ['netstat -nr', 'netstat -r -n']),
  ],
  recovery: [
    command(0, 'List volume groups known to AIX.', 'lsvg', 'rootvg\nappvg',
      'The list describes scope. It cannot prove backup completion.'),
    command(1, 'List the physical volumes belonging to appvg with the -p flag of lsvg.', 'lsvg -p appvg',
      'appvg:\nPV_NAME  PV STATE  TOTAL PPs  FREE PPs\nhdisk2   active    799        218',
      'The application disk sits outside the OS backup.'),
    ...read(2, 'loss', 'Lost minutes', '16', 'Enter the loss window in minutes from 13:44 until 14:00.',
      'The loss window is longer than the ten-minute target.'),
    command(2, 'Print the number of minutes over target using arithmetic expansion and loss minus 10.',
      'print $((loss - 10))', vars => String(Number(vars.loss) - 10),
      'The rehearsal misses RPO by six minutes. Improve log protection and retest.'),
  ],
  handover: [
    ...read(0, 'revert', 'Switch minutes', '25', 'Enter the approved switch-back duration in minutes.',
      'Keep contingency and verification separate from the switch itself.'),
    command(1, 'Assign reserve the sum of revert, 15 and 5 using arithmetic expansion.',
      'reserve=$((revert + 15 + 5))', vars => { vars.reserve = Number(vars.revert) + 15 + 5; return ''; },
      'The assignment stores the full reserve, including verification and contingency.'),
    command(2, 'Display the value of $reserve using print.', 'print "$reserve"', vars => String(vars.reserve),
      'Forty-five minutes require nine five-minute blocks.', ['print $reserve']),
    command(2, 'Use print and arithmetic expansion to subtract reserve from 60. This gives the minute within the preceding hour.',
      'print $((60 - reserve))', vars => String(60 - vars.reserve),
      'The latest safe decision is 21:15 SAST. This shortcut applies to this one-hour window.'),
  ],
};

export function accepts(step, input) {
  if (step.prompt) return input === step.example;
  // Whitespace within a quote is significant. Allow compact integer expressions.
  const normal = s => {
    if (/["']/.test(s)) return s;
    const line = s.replace(/\s+/g, ' ');
    if (!line.includes('$((')) return line;
    return line.replace(/ *([+/-]) */g, '$1').replace(/\(\( /g, '((').replace(/ \)\)/g, '))');
  };
  return [step.example, ...step.variants].some(example => normal(input) === normal(example));
}
