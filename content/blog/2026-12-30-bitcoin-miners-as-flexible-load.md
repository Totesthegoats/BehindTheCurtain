---
title: "Bitcoin miners as flexible load at a generation site"
date: 2026-12-30T09:00:00.000Z
category: client-work
tags:
  - Bitcoin mining
  - Energy
  - Flexible load
  - Edge computing
excerpt: "Why a renewable generation site would run Bitcoin miners, and the one number that decides when they should run: the strike price."
readTime: "5 min read"
featured: true
draft: true
---

I'm building an edge controller for a renewable generation client in the UK. The client runs Bitcoin miners on site as flexible load. My controller decides when the miners should use the site's power and when the site should export it instead. This post covers why that arrangement makes sense, and the number at the centre of it, the strike price.

## The problem with only exporting

A generation site earns money by exporting. In the GB market, electricity is priced per settlement period, which is half an hour, and the site's output is sold at each period's price. Most of the time that works. When generation across the grid outstrips demand, though, and the wholesale price falls. Sometimes it goes below zero, and the generator pays to export.

Without batteries the site can't store the energy, and it doesn't want to waste it. It needs a load it can switch on when exporting pays badly and switch off when exporting pays well.

## Why miners fit

Bitcoin miners suit that job well, for four reasons:

- They start and stop in minutes, and stopping loses nothing. A miner has no half-finished batch to throw away. Every hash is an independent attempt at a block.
- Their income doesn't depend on the local grid. A miner earns the same per terahash at 3 a.m. on a Sunday as at 6 p.m. on a Tuesday. The comparison with export moves with the export price, the bitcoin price and the network, and nothing local.
- Their power can be set. Within limits, a miner can run lower or higher, trading efficiency for hashrate.
- They sit behind the site's meter. Energy the miners use never crosses the grid.

They have costs too. The fleet costs money, wears faster when run hard, and needs cooling that draws power while it mines. The controller's job is to send each kWh where it earns most.

## Two numbers to compare

For every settlement period the controller compares two values.

The first is export value, what one kWh sold to the grid earns the site in that period. It starts from the wholesale price, adds the network credit for that time of day, and applies the terms of the site's export contract. The result is the amount per kWh the site actually receives.

The second is mining value, what one kWh fed to the miners earns. It starts from hashprice, the expected mining revenue per unit of hashrate per day. Hashprice comes from public data:

- the block reward, which is the block subsidy plus the average fees per block
- the network difficulty, which sets how many hashes it takes on average to find a block
- the bitcoin price in pounds

```text
BTC per TH/s per day = 1e12 * 86400 * block_reward / (difficulty * 2^32)
hashprice            = BTC per TH/s per day * BTC price
```

The pool takes a fee, and a miner delivers a little less than its rated hashrate, so the controller scales hashprice down by both. Mining value per kWh is the resulting income divided by the power the miners and their cooling draw.

## The strike price

The strike price is the export value at which running the miners and exporting earn the same. Below it, mining earns more. Above it, exporting does.

Here is an example with made-up round numbers. Suppose the fleet at its lowest setting draws 100 kW, cooling included, and earns £10 an hour from mining. Each kWh it uses earns 10p, so the strike price is 10p per kWh.

- In a period where export value is 3p, every kWh mined instead of exported gains 7p. The miners run.
- In a period where export value is 13p, every kWh mined loses 3p. The miners stop and the site exports.

The controller publishes the strike price in pounds per kWh. Anyone reading the dashboard sees the line without redoing the sums.

## Lower power earns more per kWh

Miners don't scale linearly. Push a miner harder and its hashrate rises more slowly than its power draw, so each extra kWh earns less than the one before. Run it lower and each kWh earns more.

So the strike price applies only to the lowest running setting. Running harder needs a cheaper export value to pay for itself. To continue the example, suppose the fleet at full power draws 150 kW and earns £11 an hour. The extra 50 kW earn £1 an hour, which is 2p per kWh. Full power beats the lowest setting only while export value is under 2p.

The controller calls these settings power modes. In each settlement period the fleet is off, at the floor or at full. Each pair of adjacent modes has a threshold export value between them, and the strike price is the threshold between off and the floor. With the example numbers:

| Export value | Best choice |
|---|---|
| under 2p | full |
| 2p to 10p | floor |
| over 10p | off, export everything |

Every threshold moves with hashprice. When the bitcoin price rises or the network difficulty falls, the strike price rises and the miners run on more expensive days.

## What the controller publishes

At this site the controller doesn't command the miners. It publishes two outputs every few seconds for the dispatch software that does:

- the strike price, in pounds per kWh
- a power target in kW, which is the planned power capped by what the site meters say is available

Each output carries a validity flag, an expiry time and a reason. If the controller can't establish a value, it publishes the output as invalid with a fallback of zero. If the controller freezes, its outputs expire, and the dispatch software treats an expired output like a zero. A valid target of zero is a real instruction too. It means exporting is worth more.

## A second site, a different reason

The client has a second, smaller site where the reasoning differs. That site's grid connection has an export limit, and the generator can produce more than the limit allows. The miners there use the power the grid can't take. The site's PLC sets how many miners should run, and my controller starts and stops each WhatsMiner directly. That brings a different set of problems, mostly about safety, which the third post in this series covers.

## Where it stands

At the main site the controller is in build and simulation. It runs on simulated meters and on recorded real days of prices and bitcoin data, with commissioning on site to follow. The second site went live in December 2026. The next post covers how the controller plans tomorrow from day-ahead prices, and what it does when a price feed fails.
