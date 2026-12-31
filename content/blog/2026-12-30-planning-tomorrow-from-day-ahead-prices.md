---
title: "Planning tomorrow's mining from day-ahead prices"
date: 2026-12-30T09:10:00.000Z
category: client-work
tags:
  - Energy markets
  - Day-ahead prices
  - Dynamic programming
  - Bitcoin mining
  - Python
excerpt: "How my controller picks off, a lower setting or full power for every settlement period of tomorrow, why it can't decide each period on its own, and what it does when a price feed fails."
readTime: "5 min read"
featured: false
draft: true
---

In the previous post I explained the strike price, the export value below which mining a kWh earns more than exporting it. Knowing that number for one settlement period is the easy part. The harder part is planning a whole day of settlement periods, and staying safe when the prices stop arriving.

## What the day-ahead market gives you

Electricity in GB is settled in half-hour settlement periods. The day before, day-ahead auctions set a price for each period of the next day. Once the results are out, the controller works out each period's export value, so the planner starts from a list of export values, one per period.

One detail is easy to get wrong. Settlement periods are bounded in UTC, and a UK day isn't always 48 of them. The day the clocks go forward has 46, and the day they go back has 50. The planner works on dated periods, each with a start and an end, and never assumes 48.

## Off, floor or full, by value

For each period the fleet can be off, at the floor, which runs every miner at a lower setting, or at full power. The controller values each choice in pounds for the period:

```text
value(P) = export_value * (available - P - cooling(P)) + mining_income(P)
```

P is the fleet's power. Whatever the fleet and its cooling don't use is exported. Mining income rises more slowly than power, so the floor earns more per kWh than full. Off is the case where P is zero. The controller takes whichever choice is worth most, and a tie goes to the lower power.

## Why each period can't be decided alone

If periods were independent, that would be the whole planner. They aren't. Miners take minutes to come up, and the cooling keeps running for a while after they stop. Switching every half hour would wear the equipment and waste the cooling's run-on energy. So the plan follows two rules:

- Minimum run. Once started, the fleet mines for at least a set number of periods.
- Minimum stop. Once stopped, the fleet stays off for at least a set number of periods.

Now the value of a period depends on its neighbours. Starting for one cheap half hour can commit the fleet to several expensive ones. Stopping for one expensive half hour in a cheap stretch can keep the fleet off through the cheap periods after it.

## The planner

The planner treats the day as a path through a small set of states. A state records whether the fleet is running or off, and for how many periods, counted up to the minimum. In each period the fleet either carries on or switches, and it may switch only once the count has reached the minimum. Each move earns the value of the period it lands in.

That is a standard dynamic programme. Here is a simplified version that returns the best total for the day:

```python
def moves(state, min_run, min_stop):
    running, periods = state
    limit = min_run if running else min_stop
    yield running, min(periods + 1, limit)  # carry on
    if periods >= limit:
        yield not running, 1                # switch

def best_day(values, min_run, min_stop):
    # values[t][running] is period t's value with the fleet running or off
    best = {(True, min_run): 0.0, (False, min_stop): 0.0}
    for period in values:
        nxt = {}
        for state, total in best.items():
            for running, periods in moves(state, min_run, min_stop):
                score = total + period[running]
                if score > nxt.get((running, periods), float("-inf")):
                    nxt[(running, periods)] = score
        best = nxt
    return max(best.values())
```

The real planner also charges each stop for the cooling's run-on energy, and records how it reached each state so it can walk back to the plan. It starts from the fleet's actual run state, so a minimum run that began before the plan still holds inside it. A test compares it with brute force, enumerating every valid on and off sequence over short horizons and checking that both find the same best value.

Replaying a recorded real day showed why this matters. A single half hour sat just above the strike price in the middle of a long cheap stretch. A rule that looked at each period alone would have stopped the fleet for it. The planner kept the fleet at the floor through it, because a stop would have started the minimum stop and cost the cheap periods that followed.

## Live prices during the day

Prices move during the day. When a live price is available, the controller uses it for the current period, within two limits:

- A live price can move the fleet between the floor and full inside a run. It never starts or stops the fleet. Starts and stops come only from the plan.
- The first usable decision in a settlement period stands until the next period, even if the live price moves.

Safety rules don't wait for the boundary. The power target follows the site meters every step, and an unusable input stops mining at once.

## When a price feed fails

Every input is a reading with a value, a unit, a timestamp, a source and a quality flag of ok, stale or error. Freshness limits live in config. When prices go wrong, the controller falls back in a fixed order:

- If the live price is missing or stale, it uses the day-ahead price for the period and logs a warning.
- If there is no live or day-ahead price, it curtails. The power target is published as invalid, with a fallback of zero and the reason.
- If bitcoin data is missing or stale, it holds the last good value for a limited time, marked as held, and then curtails.

A missing price invalidates the power target but not the strike price, which depends only on bitcoin data.

Two more cases needed explicit handling. A settlement period with no trades reported a price of £0.00, and a zero price would make mining look better than exporting. The controller treats a zero-volume period as no data and uses the latest period that traded. Negative prices are the opposite case. They are real and valid, and the code must not reject them.

An outage doesn't count as a planned stop. A few minutes without usable data give a zero target, but they don't restart the minimum stop. The run state and the period's decision are saved to disk and restored after a restart if the saved copy is recent, so a restart doesn't forget how long the fleet has been off.

## Replaying real days

Replay runs the controller on recorded real days of prices and bitcoin blocks, with the site meters simulated. The recorded price is both the day-ahead schedule and the live price, so the planner has perfect foresight. Replay shows what the rules would do, and it slightly overstates what they would earn.

## What's next

The plan assumes a fixed amount of power available all day. A generation forecast would improve it, and that is still an open question with the client. After that, real price feeds and the site meters replace the simulated ones.
