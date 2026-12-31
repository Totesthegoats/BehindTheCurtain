---
title: "Taking a site controller from my laptop to a live site"
date: 2026-12-31T09:00:00.000Z
category: client-work
tags:
  - Commissioning
  - PLC
  - Modbus
  - Testing
  - Bitcoin mining
  - Hydro
excerpt: "How I took the software that runs Bitcoin miners at a small hydro site from a simulator to live operation, and the failure on the first live day that my simulator had never modelled."
readTime: "4 min read"
featured: true
draft: false
---

A client wanted to use the spare power at a small hydro site in the UK to run Bitcoin miners, with the site's control system deciding how many run. I built the controller that starts and stops them, and took it from a simulation on my laptop to a live site.

The controller runs on an industrial Raspberry Pi based box in a site cabinet and takes instructions from the site's PLC over Modbus.

![Sunset over a field of grazing sheep and forested hills, seen over a dry-stone wall](/images/blog/commissioning/evening-on-site.jpg)

*Evening near the site.*

## A simulated site first

For most of the build I had nothing real to test against. The client's brief listed operating scenarios, such as a lost PLC or a power cut, and each became a scenario file. A simulator runs the real control code against each and checks rules such as never starting a miner twice. A second suite runs scenarios against deliberately broken safety code and expects the checks to fail, which shows they can catch a real fault.

## A rehearsal on spare hardware

Before the real box arrived, I installed the controller on a spare Raspberry Pi as it would run on site. My laptop played the PLC over a serial link. I killed the process, pulled the power and left it to soak.

The rehearsal caught real bugs. My fake PLC sent a zero target on its first cycle, so every test run began by shedding miners. While the PLC was lost, the controller logged the same line on every loop and flooded its own log. Both were cheaper to fix at my desk than in a cabinet.

## The bench test

The bench test was a written plan with a pass condition per test. It covers commanding one real miner remotely while someone on site watches its phase current, pulling the power on the real box, hanging the kernel to prove the hardware watchdog restarts the board, and pulling each wire from the safety input to prove a cut wire reads as stop.

![An empty black equipment rack, with extract fans mounted on the wall behind it](/images/blog/commissioning/empty-rack.jpg)

*The rack in the turbine hall, before the miners went in.*

With the real PLC on the bus, we found it wrote the target only when the value changed. My controller treated a quiet link as a lost one. The two sides waited for each other, and no miner could run. We agreed a rule that works for both and wrote it down.

## Working with the PLC engineer

The PLC belongs to the site team, and its engineer and I each own one side of the link. A written interface document says what each side writes and what each does when the other goes quiet. Each side sends a heartbeat and watches the other's. If either heartbeat stops, the other side stops the miners.

![The back of a black miner cabinet lined with round duct ports, with a person working at a makeshift desk beyond it](/images/blog/commissioning/cooling-ducts.jpg)

*The back of the miner cabinet, with my desk beyond it.*

The interface test restarts the controller, pulls the cable and withdraws the PLC's permission to mine. Both sides have to react correctly before it passes.

## Shadow mode and a staged go-live

In shadow mode the controller runs against the real site and sends nothing. I left it in shadow with the site running normally, then read every command it would have sent.

![The author giving a thumbs up beside a laptop that sits on a cardboard box](/images/blog/commissioning/commissioning-desk.jpg)

*The commissioning desk.*

The plan for going live had stages, each signed off before the next: the shadow run, then one miner with the site team present, then one phase, then the full fleet. The site team has a plain-language guide, including how to switch to shadow and back.

![An equipment rack filled with Bitcoin miners on shelves, with network cables running down one side](/images/blog/commissioning/full-rack.jpg)

*The rack with the miners in.*

## The first live day

On the first live day, every miner in service dropped out at least once. Its hashboards switched off while the controller believed it was mining. Each miner still answered and reported no error codes. The controller treated each drop-out as a fault, and faults clear slowly by design. Healthy miners sat out until someone reset them by hand, and the site ran fewer miners than the PLC asked for.

I traced the cause upstream to the mining connection, the link that gives the miners their work. It kept failing while the internet stayed up, and from each miner's side it still looked alive.

![The author holding a Bitcoin miner beside a rocky stream with a metal handrail, hills behind](/images/blog/commissioning/by-the-river.jpg)

*A miner and the stream that powers it.*

The fix treats a clean drop-out as a retry after a cool-down instead of a fault. A drop-out with error codes is still a fault. Repeated clean drop-outs still fail the miner with an alarm, so the retries stay finite.

The lesson was about my simulator. It had a drop-out scenario, and it assumed a miner that stops by itself is broken. Neither the simulator nor my bench plan modelled a connection that kept failing while every check said it was fine. A simulator models only the failures you already know about. Mine now tells a clean drop-out from a faulty one, and both scenarios run on every change.

## Watching from off site

A failed box can't send an alert, so the controller checks in with an outside monitoring service and silence raises the alarm. It reports a problem only when a person needs to act, such as a lost PLC. Failed miners are maintenance and raise no alert, so people don't learn to ignore alerts. A simulated controller never checks in, so a test copy can't keep the real site's alarm quiet.

## Next time

I'd keep the order: simulator, rehearsal, written bench plan, shadow mode, then signed stages.

I'd change three things. I'd ask how the PLC behaves on the wire as early as I asked for its register map, because my fake PLC behaved as I assumed. I'd model failures around the miners from the start, especially a connection that keeps failing and recovering. And I'd ask for a fallback mining connection before go-live.
