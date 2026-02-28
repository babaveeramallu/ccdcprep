import { useState } from "react";

// ─── DATA ────────────────────────────────────────────────────────────────────

const redTeamStats = [
  { label: "Default creds → shell", n2024: 28, n2025: 15 },
  { label: "Web exploits → shell", n2024: 10, n2025: 16 },
  { label: "App admin via default creds", n2024: 6, n2025: 15 },
  { label: "Default creds + exploit → shell", n2024: 0, n2025: 15 },
  { label: "Webshells dropped", n2024: 0, n2025: 14 },
  { label: "Privesc exploits", n2024: 4, n2025: 0 },
];

const scoringBreakdown = [
  { label: "Service Uptime", pct: "35-50%", color: "#38bdf8", desc: "Scored engine checks HTTP, HTTPS, SMTP, POP3, DNS live. NEVER block ICMP or the scoring engine." },
  { label: "Inject Tasks", pct: "35-50%", color: "#a78bfa", desc: "Business tasks delivered mid-competition. Requires reading NISE portal, writing PDF responses. Speed matters." },
  { label: "Red Team / IR", pct: "10-20%", color: "#f97316", desc: "Points lost on compromise. Recoverable 100% with a good Incident Report. Remediation = 50% of IR points." },
];

const phases = [
  {
    id: 0,
    title: "Phase 0 — First 15 Minutes Playbook",
    icon: "⚡",
    color: "#ef4444",
    goal: "The first 15 min decide the competition. Red Team hits hardest at the start when systems are default.",
    summary: "This is your run script — the exact ordered list of things to do the moment the drop flag hits. Everything here is pulled from what actually works against real MWCCDC Red Teams based on 2024 and 2025 attack data.",
    modules: [
      {
        name: "1. Kill Default Credentials Immediately",
        what: "Default creds were the #1 attack vector in 2024 (28 shells). In 2025 it dropped to 15 — teams are learning. Red Team scans port 445 the second the flag drops and tries default creds via psexec / NetExec against every Windows box simultaneously.",
        how: "Script: enumerate all local and domain users. Force-change passwords on every single account. Log the new passwords somewhere your team can see. Admin/sysadmin/root accounts can be changed freely without notifying White Team — do those first, no hesitation.",
        why: "This single action is worth more than almost anything else you can do in the competition. 28 shells in 2024 came from this alone.",
      },
      {
        name: "2. Lock Down Port 445 (SMB) Fast",
        what: "Red Team's literal first command after drop flag is: nmap -p 445 [your range]. If 445 is open and creds are default, you have a shell in under 2 minutes.",
        how: "Firewall rule: block inbound 445 from outside your internal VLAN. Also disable SMBv1 entirely (Set-SmbServerConfiguration -EnableSMB1Protocol $false). Do NOT disable SMB entirely if you need file shares between your machines — check with your team first.",
        why: "Port 445 is the single most scanned port by Red Team at competition start. Closing it forces them onto slower, noisier attack paths.",
      },
      {
        name: "3. Audit Open Ports — Kill What You Don't Need",
        what: "Red Team only needs one open port they can exploit. Every unnecessary open port is an invitation. Use the common-network-ports-cheat-sheet from the repo to cross-reference what should vs shouldn't be open.",
        how: "Run netstat -ano immediately. Map every listening port to its process. Anything not a scored service (check NISE portal for the list) or required for internal ops gets firewalled or the service gets stopped.",
        why: "The Red Team blog says: 'We shouldn't see anything that isn't a scored service on our nmap scans, yet every year we do.' Every extra open port is a free attack surface.",
      },
      {
        name: "4. Enable Windows Defender + Check AV Status",
        what: "You are allowed to install and run antivirus. Defender should already be there — make sure real-time protection is ON. Red Team uses standard tools (Metasploit, Cobalt Strike beacons) — AV catches some of it.",
        how: "Set-MpPreference -DisableRealtimeMonitoring $false. Verify with Get-MpComputerStatus. If time allows, run a quick scan.",
        why: "AV won't stop everything, but it catches the noisy standard stuff. It's free defense that costs you nothing to enable.",
      },
      {
        name: "5. Snapshot Your Baseline (Critical for IR Later)",
        what: "Before you start hardening, capture the state of the system. Running processes, scheduled tasks, registry run keys, open ports, user accounts, startup folders. This becomes your 'normal' reference.",
        how: "Run the Recon module from the tool immediately. Save output to a baseline JSON. Everything detected later that isn't in this baseline is suspicious.",
        why: "The Red Team blog explicitly says: 'If you do not know what the baseline normal is for a machine, you cannot possibly identify an anomaly.' You NEED this for Incident Reports later.",
      },
    ],
  },
  {
    id: 1,
    title: "Phase 1 — Recon & Inventory Engine",
    icon: "🔍",
    color: "#38bdf8",
    goal: "Catalogue everything on your machines. Know your attack surface better than Red Team does.",
    summary: "Everything in Phase 0 needs data. This module collects it. Runs first, runs fast, and builds the baseline your scanner and IR reports depend on. Pull references from the PowerShell Commands Reference docs in the repo.",
    modules: [
      {
        name: "System & Patch Fingerprinter",
        what: "OS version, build, installed KBs/patches, BIOS/UEFI. Compare patch list against known critical CVEs. Flag missing patches — but only ones with public exploits (Red Team won't build novel exploits in-competition).",
        how: "Get-CimInstance Win32_OperatingSystem, Get-HotFix, DISM /Get-Packages. Cross-reference against a local CVE list filtered to 'has public PoC' only.",
        why: "Patch gaps with public exploits = the exact thing Red Team looks for. The winterknight blog confirms: 'If a public PoC doesn't exist already don't worry about patching it.'",
      },
      {
        name: "Process & Service Enumerator",
        what: "Every running process, every installed service — name, binary path, run-as user, start type. Flag anything running as SYSTEM that shouldn't be, or any process with a random name (likely Meterpreter).",
        how: "Get-Service, Get-Process, tasklist /v. Cross-reference binary paths. Flag executables in C:\\Temp, C:\\Windows\\Temp, or user profile folders — those are Red Team drop zones per winterknight.",
        why: "Red Team's IOC signatures include random-named executables, processes in temp folders, and SYSTEM-context shells. This catches them.",
      },
      {
        name: "Network Port Scanner",
        what: "All listening ports on the local machine, mapped to their owning process and PID. Flags anything not on your approved service whitelist.",
        how: "Parse netstat -ano output into structured data. Match PIDs to Get-Process. Auto-flag ports like 2222, 4444, or any non-standard port per winterknight's IOC list.",
        why: "Red Team binds reverse shells and C2 beacons on non-standard ports. This is one of the fastest ways to detect an active compromise.",
      },
      {
        name: "Persistence Mechanism Scanner",
        what: "Checks ALL known Windows persistence locations that Red Team uses: scheduled tasks, registry Run keys (HKLM and HKCU), startup folders, WMI subscriptions, service hijacking.",
        how: "schtasks /query, registry reads on Run/RunOnce/RunServices keys, scan both system and per-user Startup folders. Compare against baseline snapshot.",
        why: "Per winterknight: Red Team persists via scheduled tasks, registry run keys, startup folders, service hijacking, and DLL hijacking. This catches every one of those vectors.",
      },
      {
        name: "Active Directory Audit (for Server 2019)",
        what: "If you're on the AD/DNS server: list all domain users, their enabled/disabled status, group memberships, and last logon. Flag accounts that have never logged in.",
        how: "Get-ADUser -Filter * with Select on Name, Enabled, LastLogonDate, MemberOf. Flag any enabled account with no recent logon.",
        why: "The winterknight blog says: 'If you see a user hasn't ever logged in? Lock the account. Give us no quarter.' Unused accounts with default creds are free shells.",
      },
    ],
  },
  {
    id: 2,
    title: "Phase 2 — Vulnerability & Threat Scanner",
    icon: "🐛",
    color: "#f97316",
    goal: "Find exactly what Red Team will exploit — before they do. Mapped to real 2024/2025 attack vectors.",
    summary: "This isn't a generic vuln scanner. It's built around the specific attacks Red Team actually used in MWCCDC. ZeroLogon, default app creds, webshells, privesc, persistence. Use the MITRE ebook and Red Team Playbook from the repo as reference material for attack chains.",
    modules: [
      {
        name: "Default Credential Checker",
        what: "Scans all local accounts, all installed web applications (IIS, Prestashop, Splunk, etc.), and all network services for known default username/password combinations.",
        how: "Maintain a JSON database of default creds per application. Test each one programmatically. For web apps, simulate login attempts against the local service. Flag any that succeed.",
        why: "Default creds = 28 shells in 2024, 30 compromises in 2025 (creds alone or creds+exploit). This is THE scanner that matters most.",
      },
      {
        name: "ZeroLogon & Domain Attack Scanner",
        what: "Specifically checks if your Domain Controller is vulnerable to ZeroLogon (CVE-2020-1472). Also checks for DCSync, Kerberoasting, and Silver/Golden Ticket attack prerequisites.",
        how: "Check if KB4509645 (and later cumulative updates) is installed on the DC. Verify NetLogon service hardening registry key is set. Check if machine account password is intact. Verify Kerberos SPN configuration.",
        why: "ZeroLogon was explicitly used in 2024 MWCCDC. If your DC falls to this, it's game over — attacker gets all domain hashes via secretsdump.",
      },
      {
        name: "Web Application Vulnerability Scanner",
        what: "Checks web apps running on your servers for: exposed admin panels, default credentials, known CVEs with public exploits, misconfigured headers, and webshell drop locations.",
        how: "HTTP requests to common admin paths. Header inspection (X-Powered-By leaks, missing security headers). Check write-permissions on web directories. Scan for known vulnerable versions of installed web software.",
        why: "Web exploits → shell = 16 attacks in 2025. Webshells dropped = 14. Web apps are the second biggest attack surface after default creds.",
      },
      {
        name: "Privilege Escalation Pre-check",
        what: "Runs the same checks that Winpeas/Seatbelt would run — but from the defender side. Unquoted service paths, writable directories in PATH, DLL hijack opportunities, token abuse vectors.",
        how: "Check all service binary paths for spaces without quotes. Scan PATH directories for write permissions. Check for known privesc registry keys. Enumerate token privileges on service accounts.",
        why: "If Red Team gets a low-priv shell, privesc is their next move. Running these checks yourself means you find and fix the escalation paths first. Privesc exploits = 4 attacks in 2024.",
      },
      {
        name: "LSASS & Credential Theft Detector",
        what: "Checks if LSASS is protected against credential dumping (Mimikatz). Verifies LSA protection, Credential Guard, and WDigest settings.",
        how: "Registry check: HKLM\\SYSTEM\\CurrentControlSet\\Control\\Lsa for RunAsPPL. Check if Credential Guard is enabled. Disable WDigest (prevent plaintext passwords in memory).",
        why: "Mimikatz is Red Team's go-to after getting a shell. If LSASS isn't protected, they dump every password on the box in seconds.",
      },
      {
        name: "Firewall Rule Auditor",
        what: "Audits all firewall rules for: overly permissive inbound allows, rules that would block the scoring engine, missing ICMP rules, and conflicts.",
        how: "Get-NetFirewallRule, parse and score each rule. CRITICAL: flag any rule that blocks ICMP (competition requires it). Flag any rule that could interfere with scoring engine traffic.",
        why: "Per competition rules: 'Any firewall rule, IDS, IPS, or defensive action that interferes with the functionality of the scoring engine or manual scoring checks are exclusively the responsibility of the teams.' Breaking your own scoring = self-inflicted damage. 95% of suffering is self-inflicted per winterknight.",
      },
    ],
  },
  {
    id: 3,
    title: "Phase 3 — Auto-Hardening Engine",
    icon: "🛡️",
    color: "#a78bfa",
    goal: "Fix everything the scanner found — automatically, surgically, and safely. Never break your own scored services.",
    summary: "Every fix maps back to a specific Red Team attack vector. Dry-run mode first, always. The engine knows which machine role it's on and adjusts. It will NEVER block ICMP or the scoring engine — those rules are baked in as hard constraints.",
    modules: [
      {
        name: "Credential Reset Engine",
        what: "Automatically resets all user account passwords to strong, randomly generated values. Logs the new credentials for your team. Handles admin accounts (free to change) vs scored accounts (must notify White Team) differently.",
        how: "Generate secure passwords via [System.Security.Cryptography.RandomNumberGenerator]. Separate logic for admin accounts (change silently) vs functional accounts (log for White Team notification). Domain accounts handled via Set-ADAccountPassword on the DC.",
        why: "The single highest-value action in the competition. Neutralizes the #1 attack vector immediately.",
      },
      {
        name: "Role-Aware Service Lockdown",
        what: "Disables unnecessary services based on what role the machine is. FTP server keeps FTPSVC. Web server keeps W3SVC. Workstation keeps nothing extra. Each machine gets a different hardening profile.",
        how: "Machine role is detected or configured at setup (Workstation / AD-DNS / Web / FTP). Each role has a JSON service policy: Always Keep, Always Disable, Keep If Needed. Applied automatically with logging.",
        why: "winterknight: 'Why is your mail server hosting Cockpit? Are you aware it's hosting Cockpit?' Unnecessary services are free attack surface. Kill them per role.",
      },
      {
        name: "Firewall Auto-Configurator (Scoring-Safe)",
        what: "Applies a hardened firewall ruleset per machine role. Has a BUILT-IN safety check: before applying any rule, it validates it won't block ICMP or the scoring engine's traffic patterns.",
        how: "Role-based rule templates in JSON. Pre-apply validation function checks each rule against a scoring-engine whitelist (ICMP always allowed, known scoring engine source IPs/ports never blocked). Apply via New-NetFirewallRule with full logging.",
        why: "Firewall misconfigs are the #1 source of self-inflicted damage per winterknight. This tool makes it impossible to accidentally block your own scoring.",
      },
      {
        name: "ZeroLogon & Domain Hardener",
        what: "If running on the DC: applies the NetLogon hardening registry key, verifies machine account password integrity, and locks down Kerberos settings to prevent ticket forgery.",
        how: "Set registry key HKLM\\SYSTEM\\CurrentControlSet\\Services\\Netlogon\\Parameters\\RestrictedKerberos. Verify machine account password with nltest. Disable RC4 encryption for Kerberos if possible.",
        why: "ZeroLogon was used in 2024 MWCCDC. One registry key stops it. This is a 10-second fix with massive impact.",
      },
      {
        name: "LSASS Protection Applier",
        what: "Enables LSA protection (RunAsPPL), disables WDigest, enables Credential Guard where supported. Makes Mimikatz fail.",
        how: "Set-ItemProperty on LSA RunAsPPL registry key. Disable WDigest via UseLogonCredential=0. Enable Credential Guard via MSFT_CHV WMI class or policy if on Server 2019+.",
        why: "Stops credential dumping cold. If Red Team can't dump creds, they can't pivot between machines.",
      },
      {
        name: "Dry-Run & Rollback System",
        what: "Every hardening action can be previewed before execution. Every change is logged with the previous state so it can be rolled back if it breaks something.",
        how: "-WhatIf flag on all cmdlets. Full state snapshot before each action written to rollback JSON. Rollback function reads the log and restores previous values.",
        why: "You cannot afford to break your own services. Dry-run first, validate, then apply. If something goes wrong, rollback in seconds.",
      },
    ],
  },
  {
    id: 4,
    title: "Phase 4 — Detection & Incident Response",
    icon: "🚨",
    color: "#ef4444",
    goal: "Detect Red Team in real-time. Capture evidence. Write winning Incident Reports. Get your points back.",
    summary: "IR reports are worth up to 100% of lost Red Team points back. The scoring rubric is specific: proof, timestamps, detection method, explanation, remediation, and prevention. This module captures everything you need automatically.",
    modules: [
      {
        name: "Real-Time IOC Monitor",
        what: "Watches for the exact indicators of compromise that Red Team leaves. Random process names, Temp folder activity, new scheduled tasks, registry run key changes, new network connections to unusual ports, whoami execution, sudo -l / net user execution.",
        how: "FileSystemWatcher on C:\\Temp, C:\\Windows\\Temp, user Startup folders. Scheduled task change monitor. Registry change monitor on Run keys. Process creation monitor filtered for known Red Team signatures (Winpeas, Seatbelt, Rubeus, Mimikatz names, random-name executables).",
        why: "winterknight lists the exact IOCs: random-named executables, C:\\Temp filling up, weird ports, new scheduled tasks, registry run keys. This tool watches for all of them in real time.",
      },
      {
        name: "Evidence Capture Engine",
        what: "When an IOC is detected, automatically captures: screenshot of current state, process tree, network connections, timestamps, file hashes of suspicious files, and event log entries from the relevant time window.",
        how: "Triggered by IOC monitor alerts. Captures via Get-Process tree, netstat snapshot, Get-FileHash on flagged files, Get-WinEvent for the surrounding time window. Saves everything to a timestamped evidence folder.",
        why: "IR reports require proof (screenshots/evidence) and timestamps. Capturing this automatically means you can focus on writing the report instead of scrambling for evidence.",
      },
      {
        name: "Incident Report Generator",
        what: "Pre-fills an IR report template with captured evidence. The template matches EXACTLY what the Red Team Lead grades on: proof, attack time, detection time, attack explanation, remediation, and prevention.",
        how: "JSON template with 6 required fields matching the scoring rubric. Auto-populates from evidence capture (timestamps, screenshots, process info). Exports as PDF for submission via NISE portal.",
        why: "The IR scoring breakdown is: 10% proof, 10% attack time, 10% detection method, 10% explanation, 10% remediation steps, 50% prevention. The template forces you to hit all 6. Missing prevention = losing 50% of recoverable points.",
      },
      {
        name: "Splunk Forwarder Auto-Deploy",
        what: "Splunk is provided in the competition environment. This module auto-deploys and configures the Universal Forwarder on your Windows machines to ship logs to the Splunk server. Sets up the key event source types.",
        how: "Download UF installer (if available on approved sites or pre-staged). Silent install via msiexec. Configure inputs.conf for Security, System, and Application event logs. Configure outputs.conf pointing to the Splunk server.",
        why: "winterknight says Splunk forwarder deployment is 'an excellent place to build a script around.' Shipping logs to Splunk gives you searchable detection capability and evidence for IR reports.",
      },
      {
        name: "Active Defense / Honeypot Traps",
        what: "Deploys canary tokens and honeypot files in locations Red Team commonly checks. Fake admin shares, fake credential files, fake config files. When touched, alerts fire immediately.",
        how: "Create fake files in common Red Team enumeration paths (C:\\Temp, web roots, share roots). Monitor file access via audit logs. When accessed by a non-admin process or unexpected user, trigger an alert with full access details.",
        why: "winterknight specifically recommends Active Defense: 'deploying a script that detects directory busting and having it continue feeding attackers nonsense.' This slows them down AND gives you intel for IR reports.",
      },
    ],
  },
  {
    id: 5,
    title: "Phase 5 — Monitoring Dashboard & Scoring Tracker",
    icon: "📊",
    color: "#34d399",
    goal: "See your security posture in real time. Track your score. Know instantly when something changes.",
    summary: "A local HTML dashboard that reads your scanner/monitor output and shows everything at a glance. Designed to mirror what the NISE scoring portal shows you, so you can compare and catch discrepancies fast.",
    modules: [
      {
        name: "Security Score Engine",
        what: "Calculates a 0-100 security score based on how many scanner checks pass. Weighted to match CCDC scoring priorities: service uptime checks weighted highest, then vuln fixes, then hardening completeness.",
        how: "Each check has a weight. Score updates live as the scanner reruns. Dashboard shows the score prominently with a color indicator (green/yellow/red).",
        why: "Gives your team a single number to optimize. Easy to hand off between team members — 'we're at 73, focus on the red items.'",
      },
      {
        name: "Live Alert Feed",
        what: "Real-time feed of all IOC alerts, scanner findings, and hardening actions. Color-coded by severity. Newest alerts at top.",
        how: "IOC monitor and scanner write events to a shared JSON log. Dashboard polls this log every 5 seconds and renders new events.",
        why: "During active Red Team attacks (especially after lunch when they ramp up), you need to see alerts the moment they fire.",
      },
      {
        name: "Service Health Monitor",
        what: "Checks the status of all your scored services locally — HTTP, HTTPS, SMTP, POP3, DNS — and shows green/red per service. Mirrors what the scoring engine sees.",
        how: "HTTP/HTTPS: local curl/Invoke-WebRequest to the expected pages. SMTP/POP3: Test-NetConnection to the ports. DNS: Resolve-DnsName against your DNS server. Runs every 30 seconds.",
        why: "If a service goes red on your dashboard before the scoring engine flags it, you can fix it before you lose points. Self-inflicted outages are the #1 cause of lost service points.",
      },
      {
        name: "Scheduled Re-Scan Loop",
        what: "Automatically re-runs the full scanner every 5 minutes. Catches config drift — if Red Team gets back in after you kicked them out, the scanner catches the new IOCs.",
        how: "Windows Scheduled Task or PowerShell loop that calls the scanner entry point. Results timestamped and appended to a rolling log. Dashboard reads the latest results.",
        why: "winterknight says Red Team WILL try to get back in the same way if you don't remediate. Continuous scanning catches re-entry.",
      },
    ],
  },
  {
    id: 6,
    title: "Phase 6 — Tech Stack & Repo Integration",
    icon: "⚙️",
    color: "#64748b",
    goal: "How it all fits together. How to use the resources from the GitHub repo.",
    summary: "Everything runs on PowerShell 5.1 — zero install required. The GitHub repo resources are integrated as reference data and templates. The tool is a single folder you copy to any machine.",
    modules: [
      {
        name: "GitHub Repo Integration",
        what: "The ccdcprep repo contains resources that feed directly into the tool: PowerShell Commands Reference (command cheatsheets), common-network-ports-cheat-sheet (port whitelisting), MITRE ebook (threat mapping), Red Team Playbook (attack chain reference), Nextcloud How-To (if file sharing is in scope).",
        how: "Port cheatsheet → used to build the port whitelist for the firewall auditor. PowerShell references → used as command reference during development. MITRE ebook → maps detected IOCs to MITRE ATT&CK technique IDs for IR reports. Red Team Playbook → attack chains inform which vuln checks to prioritize.",
        why: "These aren't just study materials. They're data inputs to the tool. The port cheatsheet literally becomes your firewall policy. The MITRE mapping makes your IR reports look professional.",
      },
      {
        name: "Core Stack",
        what: "PowerShell 5.1 only. No external tools needed. No installs. Copy the folder, run the launcher. Works on Windows 11, Server 2019, and Server 2022.",
        how: "Single entry point: Launch.ps1. Calls modules in order or individually. All config in JSON files. Logs to C:\\CCDC\\Logs\\.",
        why: "Competition day is chaotic. Zero-install, copy-and-run is the only viable approach. PS 5.1 is on every Windows machine already.",
      },
      {
        name: "Folder Structure",
        what: "Organized by phase. Each module is its own file. Config and data are separate from code. Easy to edit rules on the fly during competition.",
        how: "CCDC_Tool/ → Launch.ps1, /Config (machine role, known users, port whitelist), /Modules (Phase0 through Phase5), /Data (baselines, IOC signatures, CVE list, MITRE mappings), /Output (logs, evidence, IR drafts), /Dashboard (HTML file).",
        why: "Modularity means if one thing breaks, nothing else does. Separate config means you customize per machine without changing code.",
      },
      {
        name: "GitHub Repo Rules Compliance",
        what: "The repo has a Github Repository Rule2026.pdf — the tool must comply with whatever rules govern what can be in the pre-staged GitHub repo. The tool itself and all its data files should be committable to your team's repo so it's accessible during competition.",
        how: "All files are plain text (PS1, JSON, HTML). No compiled binaries. No external downloads required at runtime. The entire tool folder can be pushed to your team GitHub repo pre-competition and accessed via the Web Proxy during the event.",
        why: "Competition rules allow teams to build a GitHub repository with resources. Pre-staging the tool there means instant access at competition start with zero setup.",
      },
    ],
  },
];

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function StatBar({ label, n2024, n2025 }) {
  const max = Math.max(n2024, n2025, 1);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8", marginBottom: 4 }}>
        <span>{label}</span>
        <span style={{ display: "flex", gap: 16 }}>
          <span style={{ color: "#fb923c" }}>2024: <strong>{n2024}</strong></span>
          <span style={{ color: "#fb7185" }}>2025: <strong>{n2025}</strong></span>
        </span>
      </div>
      <div style={{ display: "flex", gap: 4, height: 18, borderRadius: 4, overflow: "hidden", background: "#1e293b" }}>
        <div style={{ width: `${(n2024 / max) * 100}%`, background: "linear-gradient(90deg,#fb923c,#fdba74)", borderRadius: 4, minWidth: n2024 ? 18 : 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#fff", fontWeight: 700 }}>
          {n2024 || ""}
        </div>
      </div>
      <div style={{ display: "flex", gap: 4, height: 18, borderRadius: 4, overflow: "hidden", background: "#1e293b", marginTop: 2 }}>
        <div style={{ width: `${(n2025 / max) * 100}%`, background: "linear-gradient(90deg,#fb7185,#fda4af)", borderRadius: 4, minWidth: n2025 ? 18 : 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#fff", fontWeight: 700 }}>
          {n2025 || ""}
        </div>
      </div>
    </div>
  );
}

function ScoringPill({ label, pct, color, desc }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ background: "#111827", border: `1px solid ${color}33`, borderRadius: 10, padding: 12, cursor: "pointer" }} onClick={() => setOpen(!open)}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 13, fontWeight: 600, color }}>{label}</span>
        <span style={{ fontSize: 18, fontWeight: 800, color }}>{pct}</span>
      </div>
      {open && <p style={{ margin: "8px 0 0", fontSize: 12, color: "#94a3b8", lineHeight: 1.5 }}>{desc}</p>}
    </div>
  );
}

export default function App() {
  const [view, setView] = useState("phases"); // "phases" | "redteam" | "scoring"
  const [selectedPhase, setSelectedPhase] = useState(null);
  const [expandedModules, setExpandedModules] = useState({});

  const toggleModule = (phaseId, idx) => {
    const key = `${phaseId}-${idx}`;
    setExpandedModules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const phase = phases.find((p) => p.id === selectedPhase);

  return (
    <div style={{ fontFamily: "'Segoe UI', system-ui, sans-serif", background: "#0a0e1a", color: "#c8d6e5", minHeight: "100vh", padding: "28px 20px" }}>
      {/* HEADER */}
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ display: "inline-block", background: "linear-gradient(135deg, #1e293b, #0f172a)", border: "1px solid #334155", borderRadius: 14, padding: "14px 32px", boxShadow: "0 0 40px rgba(99,102,241,0.12)" }}>
          <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 4, color: "#6366f1", marginBottom: 2 }}>MWCCDC 2026 — Custom Security Tool</div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, background: "linear-gradient(90deg, #818cf8, #a78bfa, #c4b5fd)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Hardening & Threat Detection Plan
          </h1>
          <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>Built from real 2024–2025 Red Team attack data + ccdcprep repo</div>
        </div>
      </div>

      {/* TOP NAV — view switcher */}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 20 }}>
        {[
          { key: "phases", label: "🗺️ Build Phases" },
          { key: "redteam", label: "🔴 Red Team Stats" },
          { key: "scoring", label: "📋 Scoring Rules" },
        ].map((v) => (
          <button key={v.key} onClick={() => { setView(v.key); setSelectedPhase(null); }} style={{
            padding: "8px 18px", borderRadius: 8, border: view === v.key ? "1px solid #6366f1" : "1px solid #1e293b",
            background: view === v.key ? "#1e1b4b" : "#111827", color: view === v.key ? "#c4b5fd" : "#64748b",
            cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.2s"
          }}>{v.label}</button>
        ))}
      </div>

      {/* ── RED TEAM STATS VIEW ── */}
      {view === "redteam" && (
        <div style={{ maxWidth: 620, margin: "0 auto" }}>
          <div style={{ background: "#111827", border: "1px solid #1e293b", borderRadius: 14, padding: 24 }}>
            <h2 style={{ margin: "0 0 4px", fontSize: 18, color: "#fb7185" }}>🔴 Actual Red Team Attack Breakdown</h2>
            <p style={{ margin: "0 0 20px", fontSize: 12, color: "#64748b" }}>Source: MWCCDC Red Team Lead (winterknight.net) — these are real numbers from the competition.</p>
            {redTeamStats.map((s) => <StatBar key={s.label} {...s} />)}
            <div style={{ marginTop: 20, padding: "14px 16px", background: "rgba(239,68,68,0.08)", borderRadius: 10, borderLeft: "3px solid #ef4444" }}>
              <div style={{ fontSize: 11, color: "#ef4444", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Key Takeaway</div>
              <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", lineHeight: 1.6 }}>
                Default credentials remain the dominant attack vector. In 2025, exploits grew significantly as teams started fixing default creds faster. Your tool must: (1) kill default creds instantly, (2) scan for exploitable vulns with public PoCs, (3) harden web apps to prevent webshell drops.
              </p>
            </div>
            <div style={{ marginTop: 12, padding: "14px 16px", background: "rgba(251,146,60,0.08)", borderRadius: 10, borderLeft: "3px solid #fb923c" }}>
              <div style={{ fontSize: 11, color: "#fb923c", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Red Team Tools Used</div>
              <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", lineHeight: 1.6 }}>
                Metasploit (ZeroLogon module, ms08_067), NetExec (credential spraying), Impacket (secretsdump, psexec), Cobalt Strike (beacons, persistence), Mimikatz (cred dump), Rubeus (Kerberos attacks), Winpeas/Seatbelt (enumeration). IOC: random-named executables, activity in C:\\Temp, new scheduled tasks, registry Run key changes.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── SCORING VIEW ── */}
      {view === "scoring" && (
        <div style={{ maxWidth: 620, margin: "0 auto" }}>
          <div style={{ background: "#111827", border: "1px solid #1e293b", borderRadius: 14, padding: 24 }}>
            <h2 style={{ margin: "0 0 4px", fontSize: 18, color: "#a78bfa" }}>📋 MWCCDC Scoring Breakdown</h2>
            <p style={{ margin: "0 0 16px", fontSize: 12, color: "#64748b" }}>Click each category. These are the actual point weights from the 2024 team pack.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {scoringBreakdown.map((s) => <ScoringPill key={s.label} {...s} />)}
            </div>
            <div style={{ marginTop: 20, padding: "14px 16px", background: "rgba(52,211,153,0.08)", borderRadius: 10, borderLeft: "3px solid #34d399" }}>
              <div style={{ fontSize: 11, color: "#34d399", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>IR Report Scoring (get points back)</div>
              <div style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.8 }}>
                <div>10% — Proof of compromise (screenshot/evidence)</div>
                <div>10% — Timestamp of attack</div>
                <div>10% — How & when detected</div>
                <div>10% — Explanation of attack + impact</div>
                <div>10% — How you kicked them out</div>
                <div style={{ color: "#34d399", fontWeight: 700 }}>50% — Prevention: how you stopped them from getting back in</div>
              </div>
            </div>
            <div style={{ marginTop: 12, padding: "14px 16px", background: "rgba(239,68,68,0.08)", borderRadius: 10, borderLeft: "3px solid #ef4444" }}>
              <div style={{ fontSize: 11, color: "#ef4444", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>⚠️ Critical Competition Rules</div>
              <div style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.8 }}>
                <div>• ICMP must stay enabled on all devices (except Palo Alto core port)</div>
                <div>• NEVER block the scoring engine — you lose points for self-inflicted outages</div>
                <div>• No offensive activity against other teams (instant DQ)</div>
                <div>• Password changes on admin accounts are free — no notification needed</div>
                <div>• Scored account password changes must be communicated to White Team</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── PHASES VIEW ── */}
      {view === "phases" && (
        <>
          {/* Phase selector buttons */}
          <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", marginBottom: 24 }}>
            {phases.map((p) => {
              const active = selectedPhase === p.id;
              return (
                <button key={p.id} onClick={() => setSelectedPhase(selectedPhase === p.id ? null : p.id)} style={{
                  display: "flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 9,
                  border: active ? `1px solid ${p.color}` : "1px solid #1e293b",
                  background: active ? `${p.color}15` : "#111827",
                  color: active ? p.color : "#64748b", cursor: "pointer", fontSize: 12, fontWeight: active ? 600 : 500,
                  transition: "all 0.2s", boxShadow: active ? `0 0 14px ${p.color}22` : "none"
                }}>
                  <span style={{ fontSize: 16 }}>{p.icon}</span>
                  <span>{p.title.split(" — ")[1] || p.title}</span>
                </button>
              );
            })}
          </div>

          {/* Selected phase detail */}
          {phase && (
            <div style={{ maxWidth: 760, margin: "0 auto", animation: "fadeIn 0.25s ease" }}>
              {/* Phase header */}
              <div style={{ background: "linear-gradient(135deg, #1e293b, #0f172a)", border: `1px solid ${phase.color}44`, borderRadius: 14, padding: "20px 24px", marginBottom: 14, boxShadow: "0 4px 24px rgba(0,0,0,0.3)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontSize: 30 }}>{phase.icon}</span>
                  <div>
                    <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: 3, color: phase.color }}>{phase.title.split(" — ")[0]}</div>
                    <h2 style={{ margin: 0, fontSize: 19, color: "#e2e8f0" }}>{phase.title.split(" — ")[1] || phase.title}</h2>
                  </div>
                </div>
                <div style={{ marginTop: 12, padding: "9px 13px", background: `${phase.color}12`, borderRadius: 8, borderLeft: `3px solid ${phase.color}` }}>
                  <div style={{ fontSize: 10, color: phase.color, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2, fontWeight: 700 }}>Goal</div>
                  <div style={{ fontSize: 13, color: "#cbd5e1" }}>{phase.goal}</div>
                </div>
                <p style={{ margin: "10px 0 0", fontSize: 12, color: "#64748b", lineHeight: 1.6 }}>{phase.summary}</p>
              </div>

              {/* Modules */}
              {phase.modules.map((mod, idx) => {
                const key = `${phase.id}-${idx}`;
                const open = expandedModules[key];
                return (
                  <div key={idx} style={{ background: "#111827", border: `1px solid ${open ? phase.color + "66" : "#1e293b"}`, borderRadius: 10, marginBottom: 8, overflow: "hidden", transition: "border-color 0.2s" }}>
                    <button onClick={() => toggleModule(phase.id, idx)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 16px", background: "none", border: "none", color: "#e2e8f0", cursor: "pointer", textAlign: "left", gap: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 26, height: 26, borderRadius: 6, background: open ? phase.color : "#1e293b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: open ? "#fff" : "#64748b", flexShrink: 0 }}>{idx + 1}</div>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{mod.name}</span>
                      </div>
                      <span style={{ fontSize: 18, color: phase.color, transition: "transform 0.2s", transform: open ? "rotate(90deg)" : "rotate(0deg)" }}>›</span>
                    </button>
                    {open && (
                      <div style={{ padding: "0 16px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
                        {[
                          { label: "What", color: "#38bdf8", bg: "rgba(56,189,248,0.07)", text: mod.what },
                          { label: "How", color: "#a78bfa", bg: "rgba(167,139,250,0.07)", text: mod.how },
                          { label: "Why", color: "#34d399", bg: "rgba(52,211,153,0.07)", text: mod.why },
                        ].map((item) => (
                          <div key={item.label} style={{ background: item.bg, borderRadius: 8, padding: "9px 12px", borderLeft: `3px solid ${item.color}` }}>
                            <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: 2, color: item.color, marginBottom: 2, fontWeight: 700 }}>{item.label}</div>
                            <div style={{ fontSize: 12, color: "#cbd5e1", lineHeight: 1.55 }}>{item.text}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Default state — no phase selected */}
          {!phase && (
            <div style={{ textAlign: "center", marginTop: 32 }}>
              <div style={{ display: "inline-block", background: "#111827", border: "1px solid #1e293b", borderRadius: 14, padding: "24px 32px", maxWidth: 520 }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>👆</div>
                <p style={{ margin: 0, fontSize: 14, color: "#94a3b8", lineHeight: 1.6 }}>Select a phase to expand its modules. Or check the Red Team Stats and Scoring Rules tabs above.</p>
                <div style={{ display: "flex", gap: 20, justifyContent: "center", marginTop: 18, paddingTop: 16, borderTop: "1px solid #1e293b" }}>
                  {[
                    { label: "Phases", val: phases.length, color: "#6366f1" },
                    { label: "Modules", val: phases.reduce((a, p) => a + p.modules.length, 0), color: "#a78bfa" },
                    { label: "Attack Vectors", val: "6", color: "#ef4444" },
                    { label: "Stack", val: "PS 5.1", color: "#38bdf8" },
                  ].map((s) => (
                    <div key={s.label} style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.val}</div>
                      <div style={{ fontSize: 9, color: "#475569", textTransform: "uppercase", letterSpacing: 1 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
        button:hover { opacity: 0.85; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: #0a0e1a; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
      `}</style>
    </div>
  );
}
