# For the mechanic: what the sources don't agree on (critics round 12, 2026-12-24)

**2026-12-25: the owner knows no mechanic, so the app takes the careful side for now** (`critics_2026_12.py`, section 11): a fault with weak or
no proof for a car was taken out, one that got rarer says "occasional", unclear prices are wider or gone, and unclear codes say when to stop.
If a mechanic ever reads this: please say what is right; one line per point is enough. The points below are as they were found.

## Models (`data/models/*.json`)

- **BMW N47 chain** (2.0 diesel): the app says 2007–2015, common. Some sources put the worst at March 2007 to January 2009, others
  to 2011, with fewer after. Make it "occasional" from 2012?
- **Mercedes OM642** oil cooler seals: better material from about 2010, but owners still report leaks. The app says "common" on
  the W212 and W166.
- **Skoda Octavia 3, Seat Leon 3, Audi A3 8V**: did the first cars have the EA189 diesel (emissions recall) or already the EA288?
- **Ford F-150 cam phaser rattle**: Ford's programs cover the 2017–2020 3.5 only. The app also lists the 2.7 and cars from 2021.
- **VW 1.9 TDI BXE** (2006–2008) connecting rods: known fault or overstated? The app recommends this engine.
- **VW 1.4 TSI twincharger** (160–180 hp): broken pistons on early engines. Only enthusiast sites say so, so the app doesn't.
- **Ford Mondeo Mk3 2.0 TDCi** injectors: mostly owner reports.
- **Opel Astra K 1.4 Turbo** pistons: weak sources only.
- **Toyota CVT** (Corolla, Yaris): the app says "common, major"; most pages blame old fluid. "Occasional"?
- **Nissan X-Trail T32**: which engines had the CVT? (On the Qashqai J11 the 1.3 DIG-T has a dual-clutch gearbox.)
- **VW Passat B7 1.8/2.0 TSI**: chain tensioner fault, as on other cars with these engines?
- **Fiat Panda 1.4 100HP**: belt, says one source only.
- **Hyundai Tucson 2.0 (US, "Nu" engine)**: Hyundai has bulletins for this engine; what is the usual fault, and how often?
- **Jeep Wrangler / Gladiator 2021–2025**: power steering pump wiring recall (26V363), found only at NHTSA.

## Codes and symptoms

- **P0016–P0019**: keep driving with care, or stop at once?
- Soot filter: what should a driver do first when the light comes on?
- "A broken timing belt: don't keep trying to start it" – right for every engine?
- Damp carpet: how serious on its own?

## US prices (`data/repair_costs.json`)

- brake_caliper $250–600 (sources from $150 to $970), cv_axle $250–750 (to $1,380), brake_pads_rotors_axle $300–700 (to $1,090),
  timing_belt $500–1,300 (with water pump from $918), wheel balancing (now priced with alignment, $90–200; others say $24–75).
- P0AA6 (isolation fault of a hybrid) $150–800: guides go to $2,000 and more.
- P0524 (oil pump): shown with an engine replacement; others say $1,151–1,357, or $3,846–5,121 for a Transit.
