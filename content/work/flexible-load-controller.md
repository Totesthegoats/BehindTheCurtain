---
title: "Flexible load controller for renewable generation"
section: client-work
summary: "An edge controller that decides, for every settlement period, whether a generation site's Bitcoin miners should use its power or let the site export it. It plans each day from day-ahead prices, publishes every decision with a validity flag and a reason, and stops the miners whenever its inputs can't be trusted."
technologies:
  - Python 3.12
  - uv
  - pydantic
  - pytest
  - mypy
  - ruff
  - Modbus RTU over RS485
  - WhatsMiner API
  - systemd
  - HTTPS with a private CA per site
  - Raspberry Pi based industrial controller
status: active
highlights:
  - "Publishes a strike price, the export value below which mining earns more than exporting"
  - "Plans tomorrow from day-ahead prices, choosing off, a lower setting or full power for each settlement period"
  - "Gives every output a validity flag, an expiry and a reason, with a fallback of zero power"
  - "Runs a heartbeat and restart handshake with the site PLC over Modbus RTU"
  - "Tested in a site simulator, on replayed real days and against the client's acceptance scenarios"
featured: true
post: 2026-12-30-bitcoin-miners-as-flexible-load
---

## The problem

A renewable generation client in the UK sells its output to the grid. When generation across the grid outstrips demand, the wholesale price falls, and sometimes it goes below zero. The client runs Bitcoin miners on site as load it can turn up, down or off. When a kWh is worth more as mining income than as export, the miners should use it. When it isn't, they should stop and the site should export.

The controller has to make that comparison for every settlement period, from prices set the day before. It has to respect how long the miners and their cooling should run once started, and never push the site into importing from the grid. It also has to fail safe. A box on a remote site will lose its data feeds, and when it does the miners should stop rather than run on stale numbers.

## What I built

I built an edge controller in Python that runs on site.

At the main generation site the controller works out hashprice from public bitcoin network data, and the export value of each settlement period from the price and the site's export terms. A day-ahead planner picks off, the floor or full power for every period of tomorrow, honouring minimum run and stop times. The two site meters cap the result, so the miners and their cooling always fit under the power available less a reserve. Every few seconds the controller publishes a strike price and a power target over HTTPS for the dispatch software that commands the miners. Each output carries a validity flag, an expiry time and a reason. A dashboard draws the site as a diagram, charts both outputs, and lists every change of target with its reason.

At a second, smaller site the controller commands the miners itself. The site PLC sets a miner-count target over Modbus RTU. The controller chooses which WhatsMiner units start and stop, keeps each phase under its cap, starts reserve miners only to cover a shortfall, and sheds load one miner at a time. Heartbeats run in both directions, and after any restart the controller waits for a fresh zero target before it adds load. It runs as a systemd service on a Raspberry Pi based industrial controller, feeds the hardware watchdog from its control loop, and checks in with an off-site monitor.

## How it is tested

The second site is live. The main site is still in build and simulation, so the evidence for it comes from the tests below.

- The core logic is pure and tested with hand-worked values, including export value equal to the strike price, stale data, missing data and a zero target.
- The day-ahead planner is checked against brute force.
- A simulator runs the controller against a site model with both meters, a fleet that follows the target, day-ahead prices and timed failures. Each scenario file states what must happen and when.
- A replay tool runs the controller through recorded real days of prices and bitcoin data.
- The client's acceptance scenarios run as scenario files, and a second suite runs them against deliberately broken safety gates and expects the checks to fail.
- A test receiver reads the published outputs as the dispatch software would and fails on any document that breaks the contract.
- Shadow mode reads the real devices and sends nothing.

## Stack

The controller is Python 3.12, managed with uv, with pydantic models for every reading and adaptor contract. Each external input sits behind an interface with a simulated and a real implementation. YAML config holds every threshold and timing. Pytest runs with the network blocked, alongside ruff and mypy, in CI on every pull request. It talks Modbus RTU over RS485 to the PLC and the WhatsMiner API to the miners, publishes over HTTPS with a private certificate authority per site, and runs under systemd on a Raspberry Pi based industrial controller.
