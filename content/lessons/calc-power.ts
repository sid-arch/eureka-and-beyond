import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "calc-power",
  title: "Power",
  summary: "Define instantaneous power as the rate of work, P = dW/dt = F·v, and find energy transferred from a power function by integrating.",
  minutes: 30,
  objectives: [
    "Compute instantaneous power P = dW/dt.",
    "Use P = F·v for forces on moving objects.",
    "Find work as the integral of power over time.",
  ],
  concepts: [
    { slug: "energy", name: "Work and energy", description: "Work, kinetic and potential energy, conservation of energy and power.", subject: "subj_phys" },
  ],
  formulas: ["calculus-mechanics"],
  blocks: [
    def("Instantaneous power", r`$P = \frac{dW}{dt}$. Since $dW = \vec F\cdot d\vec r$, dividing by $dt$ gives $P = \vec F\cdot\vec v$. Over an interval, $W = \int P\,dt$, the area under a power–time graph.`),
    example(r`A car's engine delivers 60 kW at 30 m/s`, [
      [r`F = \tfrac{P}{v} = \tfrac{60{,}000}{30} = 2000\ \text{N}`, "At constant power, the driving force drops as speed rises."],
    ]),
    example(r`Work done is W(t) = 4t³ joules`, [
      [r`P = \tfrac{dW}{dt} = 12t^2`, ""],
      [r`P(2) = 48\ \text{W}`, ""],
    ]),
    example(r`Power P(t) = 6t watts from 0 to 3 s`, [
      [r`W = \int_0^3 6t\,dt = 27\ \text{J}`, ""],
    ]),
    callout("application", "Where this shows up", r`Cyclists' power meters measure force times pedal speed, and electric-vehicle range depends on drag power, which scales as $v^3$ for quadratic drag.`),
    activity("crane-power", {
      title: "Instantaneous power and the area under P(t)",
      steps: [
        { title: "Power grows with speed", body: "Speeding up from rest, the cable force is constant but v = at grows, so P = Fv rises in a straight line.", params: { mode: "accelerate", mass: 100, speed: 1.5, accel: 1, height: 10 } },
        { title: "Work is ∫P dt", body: "The shaded area under the power–time graph is the work done so far, which equals F × height at the top.", params: { mode: "accelerate", mass: 200, speed: 1.5, accel: 2, height: 16 } },
        { title: "Constant speed", body: "At constant speed F = mg and the power is flat: P = mgv.", params: { mode: "steady", mass: 200, speed: 2, accel: 1, height: 16 } },
      ],
    }),
  ],
  questions: [
    num(2, r`A 50 N force at 30° to the velocity acts on an object moving at 4 m/s. Find the power, to one decimal place.`, 173.2, { tolerance: 0.1, unit: "W" }, ["P = F·v = Fv cos θ.", "P = (50)(4) cos 30°, with cos 30° ≈ 0.866."], r`$50 \cdot 4\cos 30°$.`),
    num(2, r`P(t) = 3t² W. Find the energy delivered from t = 1 to 2 s.`, 7, { unit: "J" }, ["Energy = ∫P dt from 1 to 2.", "The antiderivative of 3t² is t³. Evaluate from 1 to 2."], r`$t^3$ from 1 to 2.`),
    mc(2, r`Quadratic drag force is cv². The power needed to overcome it scales as…`, ["v", "v²", "v³", "constant"], 2, ["Power to push against a force at speed v: P = Fv.", "Substitute F = cv² into P = Fv and collect the powers of v."], r`$P = Fv = cv^3$.`),
    mc(3, r`A force perpendicular to the velocity delivers power…`, ["maximum", "zero", "negative", "equal to Fv"], 1, ["P = F·v = Fv cos θ.", "For perpendicular vectors θ = 90°. What is cos 90°?"], r`$\vec F\cdot\vec v = 0$.`, "review"),
  ],
});
