import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "charging-processes",
  title: "Conservation of charge and charging processes",
  summary: "Apply conservation of charge, and explain charging by friction, conduction and induction, polarization and grounding.",
  minutes: 30,
  objectives: [
    "Apply conservation of charge to contact between conductors.",
    "Describe charging by friction, conduction and induction.",
    "Explain polarization and grounding, and interpret electroscopes.",
  ],
  concepts: [
    { slug: "electrostatics", name: "Electrostatics", description: "Forces and fields produced by electric charges at rest.", subject: "subj_phys" },
  ],
  blocks: [
    def("Conservation of charge", r`The net charge of an isolated system never changes; charge only moves. When identical conducting spheres touch, they share their total charge equally.`),
    example(r`Identical spheres with +6 μC and −2 μC touch and then separate`, [
      [r`Q_{total} = 6 + (-2) = 4\ \mu\text{C}`, ""],
      [r`\text{each: } +2\ \mu\text{C}`, "Electrons flowed from the negative sphere to the positive one."],
    ]),
    def("Three ways to charge", r`Friction: rubbing transfers electrons between materials (rubber takes electrons from fur). Conduction: touching a charged object shares charge, so the object ends with the same sign. Induction: bring a charged rod near a conductor (without touching), ground the far side, remove the ground, then the rod; the conductor ends with the opposite sign.`),
    def("Polarization and grounding", r`A charged object shifts charges within a nearby neutral object (polarization), so the neutral object is attracted. Grounding connects an object to Earth, a huge reservoir that can supply or absorb electrons.`),
    callout("application", "Where this shows up", r`Fuel trucks ground themselves before pumping, and electroscopes, whose leaves spread when charged, were among the first instruments used to detect radiation.`),
    activity("charging-electroscope", {"title": "Charge an electroscope by friction, conduction and induction"}),
    activity("charging-electroscope", {"title": "Walkthrough: three ways to charge, one conserved total", "steps": [{"title": "Friction", "body": "Rubbing the rubber rod with fur moved electrons onto the rod: rod −8, fur +8. Nothing was created; the total is still zero.", "params": {"rod": "rubber", "rubs": 4, "position": "far"}}, {"title": "Polarization", "body": "Bring the rod near without touching. Electrons in the electroscope are pushed down into the leaves, which spread even though the net charge is still zero.", "params": {"rod": "rubber", "rubs": 4, "position": "near"}}, {"title": "Ground it", "body": "With the rod still near, ground the electroscope: electrons escape to Earth until the leaves are neutral. The electroscope is now positive overall.", "params": {"rod": "rubber", "rubs": 4, "position": "near", "grounded": true}}, {"title": "Induction result", "body": "Remove the ground, then the rod. The positive charge spreads into the leaves: charging by induction gives the opposite sign to the rod.", "params": {"rod": "rubber", "rubs": 4, "position": "far", "scope": 8}}]}, "watch"),
  ],
  questions: [
    num(2, r`Three identical spheres hold +8, 0 and −2 nC. Sphere A touches B, then B touches C. Find C's final charge.`, 1, { unit: "nC" }, ["When two identical conducting spheres touch, they share their total charge equally.", "First A (+8) and B (0) touch: each gets half of +8 nC. Then B touches C (−2 nC): average B's new charge with −2."], r`A and B: +4 each. B and C: $\frac{4 - 2}{2} = 1$.`),
    mc(2, r`A negatively charged rod charges a sphere by induction. The sphere ends up…`, ["negative", "positive", "neutral", "it depends on the sphere's size"], 1, ["In charging by induction, the rod never touches the sphere. The rod's charge pushes or pulls electrons in the sphere.", "The negative rod repels electrons, which escape to ground. Once the ground is removed, what is the sphere missing?"], r`Grounding lets electrons be pushed away to Earth.`),
    mc(2, r`A negatively charged rod touches a neutral electroscope. The leaves become…`, ["positive and spread", "negative and spread", "neutral", "negative and collapse"], 1, ["Touching is charging by conduction: charge actually moves from the rod onto the electroscope.", "Some of the rod's excess electrons flow on, so both leaves gain the same kind of charge. What do like charges do to each other?"], r`Charging by conduction gives the same sign.`),
    mc(3, r`A charged comb picks up neutral bits of paper because…`, ["the paper is charged", "the paper polarizes, and the nearer opposite charge is pulled more strongly", "of gravity", "of magnetism"], 1, ["The paper is neutral, but its charges can shift slightly toward or away from the comb (polarization).", "Charge opposite to the comb's ends up slightly closer to it. Since electric force weakens with distance, which force wins: the nearer pull or the farther push?"], r`Force falls off with distance.`, "review"),
  ],
});
