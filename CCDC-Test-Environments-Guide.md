# CCDC Windows Hardening Tool - Test Environment Setup Guide

## Overview

This guide provides multiple options for setting up test environments to validate your CCDC Windows hardening scripts before competition deployment.

---

## Option 1: Free/Low-Cost Local Test Environments

### 1.1 AutomatedLab (RECOMMENDED - Best for CCDC)

**Repository:** https://github.com/AutomatedLab/AutomatedLab

**Best For:** Complete CCDC environment simulation with AD, DNS, IIS, FTP, and workstations

**Features:**
- Supports Windows Server 2008 R2 through 2022
- Automated Active Directory setup
- Exchange, PKI, IIS, SQL Server support
- 3-line setup for simple labs
- Snapshot and rollback capabilities
- Works on Hyper-V and Azure

**Quick Start:**
```powershell
# Install AutomatedLab
Install-Module AutomatedLab -AllowClobber
Import-Module AutomatedLab

# Simple CCDC-style lab
New-LabDefinition -Name 'CCDCTestLab' -DefaultVirtualizationEngine HyperV

Add-LabMachineDefinition -Name DC1 -Roles RootDC -DomainName ccdc.local -Memory 2GB
Add-LabMachineDefinition -Name Web1 -Roles WebServer -DomainName ccdc.local -Memory 2GB
Add-LabMachineDefinition -Name FTP1 -Roles FileServer -DomainName ccdc.local -Memory 2GB
Add-LabMachineDefinition -Name Win10-1 -OperatingSystem 'Windows 10 Pro' -DomainName ccdc.local -Memory 4GB

Install-Lab
```

**Cost:** FREE (requires Windows eval ISOs - 180 days)

---

### 1.2 GOAD (Game of Active Directory)

**Repository:** https://github.com/Orange-Cyberdefense/GOAD

**Best For:** Advanced AD penetration testing scenarios (red team perspective)

**Features:**
- Pre-configured vulnerable AD environment
- Multiple domains and forests
- SCCM integration option
- Perfect for testing detection capabilities
- Vagrant + Ansible automation

**Configurations:**
- **MINILAB:** 2 VMs (1 DC + 1 Workstation) - Basic testing
- **FULL:** 5 VMs, 2 forests - Complete CCDC simulation
- **SCCM:** 4 VMs with Configuration Manager

**Quick Start:**
```bash
git clone https://github.com/Orange-Cyberdefense/GOAD
cd GOAD
# Follow provider-specific setup (VirtualBox, VMware, Proxmox, Azure)
```

**Cost:** FREE (uses eval licenses)

---

### 1.3 Invoke-ADLabDeployer

**Repository:** https://github.com/outflanknl/Invoke-ADLabDeployer

**Best For:** Red/Blue team testing with custom configurations

**Features:**
- Supports Windows 7 through Windows Server 2022
- Multiple subnets via RRAS
- Office installation automation
- Custom VM configurations via XML
- Low resource usage through smart sysprep

**Requirements:**
- Windows Server host with Hyper-V
- Pre-prepared base images (VHD files)
- PowerShell 2.0+

**Setup:**
```powershell
git clone https://github.com/outflanknl/Invoke-ADLabDeployer
# Edit XML config file to define your lab layout
.\Invoke-ADLabDeployer.ps1 -Lab "config.xml"
```

**Cost:** FREE (requires Windows eval ISOs)

---

### 1.4 CCDC Packer Base Boxes

**Repository:** https://github.com/ccdc-opensource/packer-ccdc-basebox-windows

**Best For:** Official CCDC-style base images for Vagrant

**Features:**
- Pre-built Windows Server 2019/2022 images
- Windows 10/11 workstation images
- Ansible provisioning
- VirtualBox and Hyper-V support
- Optimized for CCDC scenarios

**Quick Start:**
```bash
git clone https://github.com/ccdc-opensource/packer-ccdc-basebox-windows-server-2019
cd packer-ccdc-basebox-windows-server-2019

# Build Windows Server 2022
packer build -on-error=abort windows-2022.pkr.hcl

# Use with Vagrant
vagrant box add ccdc-basebox/windows-server-2022 output/windows-server-2022.box
vagrant init ccdc-basebox/windows-server-2022
vagrant up
```

**Cost:** FREE

---

## Option 2: Azure Cloud Testing (Free Credits Available)

### 2.1 Azure DevTest Labs (RECOMMENDED for Cloud)

**Overview:** Microsoft's purpose-built service for dev/test environments

**Free Tier Benefits:**
- DevTest Labs service itself is **FREE**
- Only pay for VM compute time (heavily discounted)
- **$200 Azure credit** for 30 days (new accounts)
- Auto-shutdown to minimize costs
- Visual Studio subscribers get monthly credits

**Key Features:**
- Pre-configured VM templates with artifacts
- Auto-shutdown/startup schedules
- Cost tracking and quotas
- Reusable custom images
- Windows Server 2008 R2 - 2022 support
- Integration with CI/CD pipelines

**Setup Instructions:**

1. **Create Free Azure Account:**
   - Visit: https://azure.microsoft.com/free
   - Get $200 credit for 30 days
   - No automatic charges after trial

2. **Create DevTest Lab:**
```powershell
# Via Azure Portal
# 1. Search "DevTest Labs"
# 2. Click "Create"
# 3. Configure:
#    - Name: CCDC-Test-Lab
#    - Region: (closest to you)
#    - Auto-shutdown: Enabled at 7 PM
```

3. **Create Test VMs:**
   - Windows Server 2019/2022 (AD/DNS)
   - Windows Server with IIS
   - Windows 10/11 Workstation
   - Add artifacts: PowerShell, Git, Sysmon

**Cost Optimization:**
- Enable auto-shutdown (runs 8 hours/day = ~$20/month per VM)
- Use B-series VMs (cheapest, good for testing)
- Delete VMs when not in use
- Example costs with $200 credit:
  - 4 VMs × 8 hours/day × 30 days = **~$80/month**
  - Covers 2+ months of testing

**Visual Studio Subscriber Benefits:**
- MSDN Platforms: $100/month credit
- Professional: $50/month credit
- Enterprise: $150/month credit
- No cost for up to credit limit

---

### 2.2 Azure Free Services

**Always Free (12 months):**
- 750 hours B1S VM (Windows or Linux)
- 64 GB × 2 managed disks

**Use Case:** Single test server running 24/7 for 31 days

**Setup:**
```bash
# Create via Azure CLI
az vm create \
  --resource-group CCDC-Test \
  --name DC01 \
  --image Win2022Datacenter \
  --size Standard_B1s \
  --admin-username ccdc-admin \
  --admin-password <secure-password>
```

---

## Option 3: Local Virtualization (VirtualBox/VMware)

### 3.1 Manual Setup with Evaluation ISOs

**Download Windows Evaluation ISOs (FREE):**

1. **Windows Server 2022 Evaluation (180 days):**
   - https://www.microsoft.com/en-us/evalcenter/evaluate-windows-server-2022

2. **Windows Server 2019 Evaluation (180 days):**
   - https://www.microsoft.com/en-us/evalcenter/evaluate-windows-server-2019

3. **Windows 10/11 Enterprise Evaluation (90 days):**
   - https://www.microsoft.com/en-us/evalcenter/evaluate-windows-10-enterprise

**VirtualBox Setup:**
```bash
# Install VirtualBox
# Download from: https://www.virtualbox.org/

# Recommended VM specs for testing:
# - DC/DNS: 2GB RAM, 2 CPU, 60GB disk
# - Web Server: 2GB RAM, 2 CPU, 60GB disk
# - FTP Server: 2GB RAM, 2 CPU, 40GB disk
# - Workstation: 4GB RAM, 2 CPU, 60GB disk
```

**Network Configuration:**
- Create Internal Network for lab isolation
- NAT adapter for internet access
- Configure static IPs: 192.168.100.x/24

---

## Option 4: Pre-Built Training Labs

### 4.1 Windows Server Lab Examples

**Repository:** https://github.com/letisiapangataa/windows-server-lab

**Features:**
- Windows Server 2022 setup
- AD DS management scripts
- RBAC implementation
- GPO automation via PowerShell
- Monitoring and disaster recovery examples

**Quick Clone:**
```bash
git clone https://github.com/letisiapangataa/windows-server-lab
cd windows-server-lab/scripts
# Review PowerShell automation scripts
```

---

### 4.2 Active Directory Lab Projects

**Simple Tutorial-Based Labs:**

1. **JonCyberGuy's AD Lab**
   - Repository: https://github.com/JonCyberGuy/ActiveDirectoryLab
   - Tutorial-style setup
   - PowerShell script for 1000+ users
   - VMware-based

2. **AdiH8's AD Lab**
   - Repository: https://github.com/AdiH8/Active-Directory-Lab
   - VirtualBox-based
   - Follows Josh Madakor tutorial
   - Simple setup for beginners

---

## Recommended Test Configurations for CCDC Tool

### Configuration 1: Minimal Test Lab (4 VMs)

**Purpose:** Quick validation of all tool modules

| VM | OS | Role | RAM | Purpose |
|----|-----|------|-----|---------|
| DC01 | Server 2022 | AD/DNS | 2GB | Test AD hardening, honeypots, GPO |
| WEB01 | Server 2022 | IIS | 2GB | Test web server hardening |
| FTP01 | Server 2019 | FTP | 2GB | Test FTP hardening |
| WS01 | Windows 11 | Workstation | 4GB | Test endpoint hardening |

**Total Resources:** 10GB RAM, 4 CPUs

---

### Configuration 2: Full Competition Simulation (6 VMs)

**Purpose:** Complete CCDC environment replication

| VM | OS | Role | RAM | Purpose |
|----|-----|------|-----|---------|
| DC01 | Server 2022 | AD/DNS | 2GB | Primary domain controller |
| DC02 | Server 2019 | AD/DNS | 2GB | Secondary DC (replication testing) |
| WEB01 | Server 2022 | IIS/SMTP | 2GB | Web + mail server |
| FTP01 | Server 2019 | FTP | 2GB | File transfer server |
| WS01 | Windows 11 | Workstation | 4GB | Blue team workstation |
| WS02 | Windows 10 | Workstation | 4GB | Additional endpoint |

**Total Resources:** 16GB RAM, 8 CPUs

---

## Testing Workflow

### Pre-Deployment Testing

1. **Phase 0 - System Identification:**
```powershell
# Test on each VM type
.\Main-Tool.ps1 -TestMode
# Verify: DetectedRole, Confidence score, ScoringServices
```

2. **Phase 0.5 - Backup:**
```powershell
# Verify backup creation
.\Main-Tool.ps1
# Check: C:\CCDC-Backups\<timestamp>\
# Confirm: firewall_backup.wfw, registry_*.reg, services_state.xml
```

3. **Phase 1 - Hardening:**
```powershell
# Test hardening without full deployment
# Monitor: Event logs, registry changes, service states
# Verify: SMBv1 disabled, PowerShell logging enabled, LSASS protection
```

4. **Rollback Testing:**
```powershell
# Critical: Test rollback capability
.\Main-Tool.ps1 -ForceRollback
# Verify: All settings restored, services operational
```

### Scoring Service Validation

Create test scoring script:

```powershell
# Test-ScoringServices.ps1
$services = @(
    @{ Name = "HTTP"; Port = 80; Type = "Web" },
    @{ Name = "HTTPS"; Port = 443; Type = "Web" },
    @{ Name = "DNS"; Port = 53; Type = "DNS" },
    @{ Name = "FTP"; Port = 21; Type = "FTP" }
)

foreach ($service in $services) {
    $result = Test-NetConnection -ComputerName localhost -Port $service.Port
    Write-Host "$($service.Name): $($result.TcpTestSucceeded)" -ForegroundColor $(if($result.TcpTestSucceeded){"Green"}else{"Red"})
}
```

### Detection Testing

Simulate attacks to test detection:

```powershell
# Test honeypot detection
# 1. Attempt logon to honeypot account
# 2. Access honeypot files
# 3. Verify alert generation: C:\CCDC-Logs\alerts.json

# Test LOLBin detection
# Run: certutil -urlcache -f http://example.com test.txt
# Verify: Detection alert generated

# Test persistence detection
# Create scheduled task
# Verify: Alert in C:\CCDC-Logs\alerts.json
```

---

## Cost Comparison

| Option | Setup Time | Monthly Cost | Best For |
|--------|------------|--------------|----------|
| AutomatedLab (Local) | 2 hours | $0 (uses eval ISOs) | Complete control, offline testing |
| GOAD (Local) | 3 hours | $0 (uses eval ISOs) | Red team perspective testing |
| Azure DevTest Labs | 30 min | $0-80 (with credits) | Cloud-based, easy setup, auto-shutdown |
| Azure Free Tier | 1 hour | $0 (12 months) | Single VM continuous testing |
| VirtualBox Manual | 4 hours | $0 (uses eval ISOs) | Learning, full customization |

---

## Recommended Approach

### For CCDC Competition Preparation:

1. **Week 1-2: Local Testing**
   - Use AutomatedLab for initial development
   - Test all modules in isolated environment
   - Verify rollback functionality

2. **Week 3-4: Azure DevTest**
   - Deploy to Azure using free credits
   - Test in cloud environment (similar to competition)
   - Practice rapid deployment scenarios
   - Validate network isolation features

3. **Week 5-6: Competition Simulation**
   - Use GOAD for red team attack simulation
   - Test detection capabilities against real attack tools
   - Validate incident response automation
   - Time full deployment workflow

### Budget-Conscious Testing:

1. **Free Option:** AutomatedLab + Windows Eval ISOs
   - Complete testing capability
   - Rebuild every 180 days
   - No ongoing costs

2. **Hybrid Option:** Local + Azure Free Tier
   - Local for development
   - Azure for cloud validation
   - Zero cost if within free tier limits

---

## Additional Resources

### CCDC-Specific Tools:

1. **ScoreEngine** (https://github.com/starkriedesel/ScoreEngine)
   - Practice scoring engine
   - Test service validation logic

2. **WindowsCCDC** (https://github.com/megatop1/WindowsCCDC)
   - Collection of hardening scripts
   - Comparison/reference implementation

3. **CCDC Scripts** (https://github.com/mike-bailey/CCDC-Scripts)
   - Educational batch/PowerShell examples
   - Learn competition techniques

### Microsoft Documentation:

- **DevTest Labs Guide:** https://learn.microsoft.com/en-us/azure/devtest-labs/
- **Windows Server Evaluation:** https://www.microsoft.com/en-us/evalcenter
- **Hyper-V Setup:** https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/

---

## Quick Start Recommendation

**For immediate testing (today):**

```powershell
# Option A: Azure DevTest Labs (fastest)
# 1. Sign up: https://azure.microsoft.com/free ($200 credit)
# 2. Create DevTest Lab
# 3. Deploy Windows Server 2022 VM
# 4. Test tool deployment in <1 hour

# Option B: AutomatedLab (best for ongoing)
Install-Module AutomatedLab -AllowClobber
Import-Module AutomatedLab
# Follow quick start above
# Full lab ready in ~2 hours
```

---

## Troubleshooting

### Common Issues:

**Hyper-V not available:**
- Enable via: `Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -All`
- Requires Windows 10/11 Pro or Server

**Insufficient RAM:**
- Reduce VM allocations to 1GB each
- Run fewer VMs simultaneously
- Close other applications

**Network connectivity issues:**
- Verify NAT/Internal network configuration
- Check Windows Firewall on host
- Ensure DNS points to DC for domain-joined VMs

**Eval license expiration:**
- Download fresh ISOs every 180/90 days
- Snapshot VMs before expiration
- Rebuild from snapshots with new licenses

---

## Security Note

⚠️ **WARNING:** These are TEST environments only. Do NOT:
- Use production credentials
- Connect to production networks
- Deploy on internet-facing systems without isolation
- Use in actual enterprise environments

All test environments should be:
- Isolated from production networks
- Using unique test credentials
- Destroyed after testing
- Never left running unattended

---

## Support

- **AutomatedLab Issues:** https://github.com/AutomatedLab/AutomatedLab/issues
- **GOAD Issues:** https://github.com/Orange-Cyberdefense/GOAD/issues
- **Azure Support:** https://portal.azure.com (create support ticket)

---

**Last Updated:** February 2026
**Document Version:** 1.0
