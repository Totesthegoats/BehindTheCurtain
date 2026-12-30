---
title: "Getting the safety handshake right with a PLC"
date: 2026-12-30T09:20:00.000Z
category: client-work
tags:
  - PLC
  - Modbus
  - Safety
  - Bitcoin mining
  - Testing
excerpt: "Heartbeats in both directions, a restart handshake that never reuses a stale target, and what my controller does when it loses the meters, the miners or the PLC."
readTime: "5 min read"
featured: false
draft: true
---

At my client's second, smaller generation site, the controller I'm building starts and stops the miners itself, on instructions from a PLC the site team owns. A serial cable connects the two, and most of my work there has gone into making that link fail safe.

## Who does what

The PLC reads the site's export and, at each review, sets a target, which is a whole number of miners. It also drives a hardwired 24 V permissive that allows or blocks mining.

The controller turns the target into start and standby commands for each WhatsMiner. It chooses which miners to use and keeps each phase under its cap.

The link is Modbus RTU over RS485, with the PLC as master and the controller as slave. The interface is four holding registers, two in each direction:

```text
written by the PLC               written by the controller
  target     miner count           deployed    miners that may draw power
  watchdog   must keep changing    heartbeat   toggles while healthy
```

## Heartbeats both ways

A device answering on a Modbus bus only proves its serial port works, so each side needs proof that the other's program is running.

The PLC writes a watchdog value that changes about once a second, and the controller checks only that it changes. The PLC generates it in its program rather than on the HMI, so a PLC fault stops it too. If the watchdog freezes for a few seconds, the controller blocks new starts. If it stays frozen, the controller sheds the miners to standby and waits.

The controller's heartbeat toggles every second. If it stops changing for a set time, the PLC treats the controller as lost, sets the target to zero and raises an alarm.

The controller also holds its heartbeat on purpose, in two cases:

- It is blind. No miner has answered a poll recently, so it can't tell what is running.
- It is waiting for a zero target after a restart or a fault.

So one rule on the PLC side covers a dead controller, a blind one, and one asking for a zero.

## The restart handshake

After any restart or safety stop, the controller must not pick up its old target, which was set for a site that may have changed since. It enters a state I call awaiting zero. It accepts no increase until the PLC's watchdog is changing, the permissive says yes, and the PLC has written a target of zero.

If the PLC's target is above zero, the controller holds its heartbeat. The PLC's controller-lost rule fires and the target goes to zero. The controller takes the zero, its heartbeat runs again, and the PLC adds miners back one review at a time.

The site's PLC added a twist. It writes a register only when the value changes, so a PLC that already had a target of zero never sends it again, and the controller could wait forever. We agreed a timeout. With the watchdog changing and no target written, the controller takes the target as zero once it has held its heartbeat for longer than the PLC's controller-lost time. By then the PLC has set its own target to zero, so both sides agree.

```python
def wait_is_over(target, plc_alive, permissive_yes, held_for_s, assume_zero_after_s):
    if not (plc_alive and permissive_yes):
        return False
    if target == 0:
        return True
    # A PLC that writes only on change never resends a zero it already had.
    return target is None and held_for_s >= assume_zero_after_s
```

## The permissive and paced sheds

The permissive is a 24 V signal from the PLC to an input on the controller. 24 V means mining is allowed. The input has a pull-down, so a cut wire or a lost supply reads as no, and on no the controller puts every miner in standby at once.

Permissive no is the main case that stops running miners all at once. A lower target, a lost PLC or an invalid target sheds one running miner per interval instead. A sudden drop in load at this site raises export just as suddenly, and a large enough step can trip the generator's protection.

## Losing the miners

A miner that stops answering might be unplugged, or mining at full power behind a dead network port. The controller can't tell, so it assumes the worse. An unreachable miner that was running keeps its slot and its phase, and still counts as deployed.

Only verified standby releases a slot. That needs a status reply showing the hashboards off and the power supply drawing no more than the measured standby draw. Zero hashrate isn't evidence, because a running miner with no work from its pool hashes nothing and still draws power.

The controller reports the deployed count as it is, never clamped to the target's range. Just after a restart, before the first poll, every miner counts as deployed.

## Losing the meters

The first site has no PLC. There the controller works from two site meters, and it never holds a meter reading over. A reading in error, stale, timestamped in the future or implausible gives a zero power target at once. So do two readings taken too far apart, and so does any import from the grid. The published outputs also expire, so a frozen controller can't leave the miners running on an old instruction.

None of this replaces the site's protection. Breakers, PDU limits and phase-current protection must hold on their own, and the controller's limits are a second layer. No test may pass by weakening a limit or a safety check.

## Testing against a simulated site

I can't rehearse restart handshakes on a working generation site, so the controller runs against a simulated one:

- The safety gate and the dispatcher are pure functions, tested with hand-worked cases.
- The simulator runs the real gate and dispatcher second by second against a site model with a generator, miners with start delays and faults, and a PLC that sets each target by the agreed review rule.
- The client's brief came with a matrix of operating scenarios, such as PLC loss, a frozen heartbeat and a controller restart. Each has a scenario file, and every run checks invariants such as never exceeding a phase cap and never starting a miner twice.
- A second suite runs the scenarios against deliberately broken safety gates and PLC models, and expects the checks to fail.
- A fake PLC plays the master from a laptop through a USB to RS485 adapter. In tests, socat links two virtual serial ports, so the Modbus code runs end to end without hardware.
- Shadow mode reads the real PLC and miners and sends nothing. Live mode needs a config setting and a command-line flag.

On the box, the controller runs as a systemd service on a Raspberry Pi based industrial controller. Only the control loop's tick feeds its hardware watchdog, so a hung loop restarts the board even while other threads run.

## The first live day

The second site went live in December 2026, and the first day turned up a failure the simulator never modelled. Every miner in service dropped out at least once. Its hashboards switched off by themselves while the controller believed it was mining. Each miner still answered and reported no error codes.

The cause was upstream. The miners get their work through a proxy on the controller box, and the proxy's link to the pool kept failing while the internet itself stayed up. With no work to do, a miner restarts its mining process, and if the restart takes long enough it reports that it has stopped. The miner can't tell the controller why, because its only pool is the proxy and the proxy still looks alive.

The controller had treated each drop-out as a fault, and faults clear slowly by design. After two drop-outs a healthy miner sat out until someone reset it by hand, and the fleet ran short of the PLC's target. The fix separates the two cases. A drop-out with error codes is still a fault. A clean drop-out holds the miner in standby, frees its slot for a replacement at once, and lets it retry after a cool-down. Repeated clean drop-outs within a window still fail the miner and raise an alarm, so the retries stay finite.

The lesson for me was about the simulator. It modelled miners that fail with error codes, because that is what the documentation describes. It now models clean drop-outs too, and scenarios for them and their cool-down run in CI on every change.
