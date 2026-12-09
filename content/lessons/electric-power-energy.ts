import { activity, callout, def, example, lesson, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "electric-power-energy",
  title: "Electric power and energy",
  summary: "Compute electric power with P = IV, I²R and V²/R, convert energy to kilowatt-hours and estimate electricity costs.",
  minutes: 25,
  objectives: [
    "Use P = IV, P = I²R and P = V²/R.",
    "Convert between joules and kilowatt-hours.",
    "Estimate the cost of running household devices.",
  ],
  concepts: [
    { slug: "circuits", name: "Electric circuits", description: "Current, voltage and resistance in series and parallel circuits.", subject: "subj_phys" },
  ],
  blocks: [
    def("Electric power", r`Power is the rate of energy transfer: $P = IV$. Combining with Ohm's law gives $P = I^2R = \frac{V^2}{R}$. Power is measured in watts (1 W = 1 J/s).`),
    def("Kilowatt-hours", r`Utilities bill energy in kilowatt-hours: $1\ \text{kWh} = 1000\ \text{W} \times 3600\ \text{s} = 3.6 \times 10^6\ \text{J}$. Energy = power × time.`),
    example(r`A 60 W bulb on a 120 V circuit`, [
      [r`I = \tfrac{P}{V} = \tfrac{60}{120} = 0.5\ \text{A}`, ""],
      [r`R = \tfrac{V}{I} = 240\ \Omega`, ""],
    ]),
    example(r`Monthly cost: the bulb runs 5 h/day for 30 days at 15 cents per kWh`, [
      [r`E = 0.060\ \text{kW} \times 150\ \text{h} = 9\ \text{kWh}`, ""],
      [r`\text{cost} = 9 \times 0.15 = \$1.35`, ""],
    ]),
    callout("application", "Where this shows up", r`An LED bulb gives the same light as a 60 W incandescent at about 9 W, so swapping cuts that cost by 85%. Circuit breakers trip when total current (total power ÷ 120 V) exceeds about 15–20 A.`),
    activity("household-power", {"title": "Run the bill: power, kilowatt-hours and cost of household devices", "params": {"device": "bulb", "hours": 5, "price": 15}}),
    activity("household-power", {"title": "Walkthrough: where the electricity bill comes from", "steps": [{"title": "A 60 W bulb", "body": "On 120 V a 60 W bulb draws I = P/V = 0.5 A and acts like a 240 Ω resistor. Five hours a day for 30 days is 9 kWh, which costs 1.35 dollars at 15 cents per kWh.", "params": {"device": "bulb", "hours": 5, "price": 15}}, {"title": "Swap to LED", "body": "An LED bulb gives the same light at 9 W. Same hours, same price: the monthly cost drops by 85%.", "params": {"device": "led", "hours": 5, "price": 15}}, {"title": "Big power, short time", "body": "A 1800 W hair dryer draws 15 A, right at a typical breaker's limit, but used 12 minutes a day it costs less per month than the refrigerator, which runs all day.", "params": {"device": "dryer", "hours": 0.2, "price": 15}}, {"title": "Higher voltage, less current", "body": "On a 230 V supply the same 1800 W needs only about 7.8 A, since P = IV.", "params": {"device": "dryer", "hours": 0.2, "price": 15, "voltage": "230"}}]}, "watch"),
  ],
  questions: [
    num(1, r`A toaster draws 10 A at 120 V. Find its power.`, 1200, { unit: "W" }, ["Electrical power is $P = IV$.", "Multiply 10 A by 120 V."], r`$10 \times 120$.`),
    num(2, r`A 2 Ω heater carries 5 A. Find its power.`, 50, { unit: "W" }, ["Without the voltage, use $P = I^2R$.", "Substitute: $5^2 \\times 2$."], r`$I^2R = 25 \times 2$.`),
    num(2, r`A 1500 W space heater runs 4 hours. How many kWh does it use?`, 6, { unit: "kWh" }, ["Energy is power times time, $E = Pt$. Use kilowatts and hours to get kWh.", "1500 W is 1.5 kW. Multiply by 4 h."], r`$1.5 \times 4$.`),
    num(3, r`At 12 cents per kWh, what does running a 100 W TV for 3 hours a day for 30 days cost, in dollars?`, 1.08, { tolerance: 0.01, unit: "dollars" }, ["First find the energy in kWh, then multiply by the price per kWh.", "100 W is 0.1 kW, and the TV runs $3 \\times 30 = 90$ h in total. Multiply to get kWh.", "Multiply that energy by 0.12 dollars per kWh."], r`$0.1 \times 90 = 9$ kWh, then $9 \times 0.12$.`, "review"),
  ],
});
