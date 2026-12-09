# DGX Spark Initial Setup Guide

A field-tested runbook for taking an NVIDIA DGX Spark (GB10) from unboxing to a verified headless compute node and a ConnectX-7 RDMA fabric. It was tested on Acer Veriton GN100 units. Every hostname, address, and account in the guide is a placeholder.

[Read the live guide](https://hyungt.ae/spark-setup/)

## Runbook sections

1. **Before power-on and first boot.** Configure the switch port first, use the supplied 240 W power supply, leave QSFP cables unplugged, and set the account, hostname, DHCP reservation, and UTC.
2. **Upgrade to kernel 1025 before rebooting.** Skip the faulty `7.0.0-1024-nvidia` kernel, recover the expected `openssh-server` dpkg failure without purging, and check GRUB before the first reboot.
3. **Firmware updates and a full AC power drain.** Flash LVFS firmware, then unplug the power brick for at least a minute so the new firmware fully activates.
4. **Verify the kernel, driver, and a clean boot.** Confirm the prebuilt `580.178.04` driver, zero Xid errors, and the `power_wrap` blacklist, and trial newer kernels on one node first.
5. **Remove bundled desktop apps safely.** Purge apps, then immediately mark the remaining packages manual so `autoremove` cannot remove the desktop stack.
6. **Remote access, SSH hardening, and optional NAS.** Set up Tailscale, test key login, switch to keys-only, and avoid the Tailscale SSH memlock trap for RDMA.
7. **Headless mode, EC power-latch fix, and OS tuning.** Boot to `multi-user.target`, prevent the 14 W EC power latch with `chrony` and no hardware clock, trim unused host daemons and unattended upgrades, set `vm.watermark_boost_factor=0` against UMA fragmentation, tune the CPU governor, GPU clocks, and container limits, and set up Docker, NCCL, and MPI.
8. **Multi-node ConnectX-7 fabric.** Cable only when every unit is off, then build a switchless 4-node QSFP ring or a switched RoCEv2 fabric with PFC and ECN, and tune NCCL channels and buffers to remove the switched mid-size dip.
9. **Fleet parity and troubleshooting.** Compare nodes with one command, and look up common symptoms and their fixes.

## Preview locally

Run from the repository root, then visit the address printed by the server:

```sh
python3 -m http.server
```

The guide works without JavaScript; the theme switcher, scroll-spy, contents drawer, source filters, and copy buttons are progressive enhancements.
