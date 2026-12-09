import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "newtons-first-law",
  title: "Newton's first law and inertia",
  summary: "Understand that objects keep their velocity unless a net force acts, connect inertia to mass, and analyze objects in equilibrium.",
  minutes: 25,
  objectives: [
    "State Newton's first law.",
    "Explain inertia and its connection to mass.",
    "Use the equilibrium condition ΣF = 0 to find an unknown force.",
  ],
  concepts: [
    { slug: "newtons-laws", name: "Newton's laws of motion", description: "Three laws relating forces to changes in motion.", subject: "subj_phys" },
  ],
  blocks: [
    def("First law", r`An object at rest stays at rest, and an object in motion keeps moving at constant velocity, unless acted on by a nonzero net force. Motion doesn't need a force; changes in motion do.`),
    def("Inertia and equilibrium", r`Inertia is the tendency to resist changes in velocity; mass measures it. An object with zero net force (at rest or at constant velocity) is in equilibrium: $\sum \vec{F} = 0$.`),
    example(r`A crate slides at constant velocity while pushed with 120 N. How large is the friction force?`, [
      [r`\text{constant velocity} \Rightarrow \sum F = 0`, ""],
      [r`f = 120\ \text{N, opposite the push}`, ""],
    ]),
    callout("warning", "A common misconception", r`A hockey puck gliding across ice doesn't need a force to keep moving; it slows only because of a little friction. The ancient idea that motion needs a constant push is wrong.`),
    callout("application", "Where this shows up", r`Seat belts exist because of inertia: in a sudden stop, your body keeps moving forward until a force (the belt, ideally) stops it.`),
    activity("force-cart", {
      title: "Push a crate: motion keeps going without a force",
      steps: [
        { title: "Balanced forces", body: "The crate already slides at 2 m/s. The 29.4 N push exactly matches kinetic friction (0.3 × 98 N), so the net force is zero. Press Play: the velocity stays constant. This is equilibrium while moving.", params: { force: 29.4, mass: 10, mus: 0.4, muk: 0.3, v0: 2 } },
        { title: "Remove the push", body: "Now there is no push, only friction. Press Play: friction is the net force, so the crate slows and stops. Friction, not a lack of pushing, is what stops things.", params: { force: 0, mass: 10, mus: 0.4, muk: 0.3, v0: 2 } },
        { title: "Take away friction too", body: "On ice with no push the net force is zero. Press Play: the crate keeps moving at 2 m/s forever. No force is needed to keep it moving.", params: { force: 0, mass: 10, mus: 0, muk: 0, v0: 2 } },
        { title: "Inertia depends on mass", body: "On ice, push a 50 kg crate with 50 N, then set the mass to 5 kg. The same force changes the light crate's velocity ten times faster: more mass means more inertia.", params: { force: 50, mass: 50, mus: 0, muk: 0, v0: 0 } },
      ],
    }),
  ],
  questions: [
    mc(1, r`A spacecraft far from any star or planet turns off its engines. It will…`, ["slow down and stop", "keep moving at constant velocity", "speed up", "fall"], 1, ["Newton's first law: with no net force, an object's velocity doesn't change.", "Far from any planet, gravity and air resistance are negligible. What happens to a moving object with no force on it?"], r`No net force, no change in velocity.`),
    num(2, r`A lamp hangs at rest from a cord. Its weight is 30 N. What is the tension in the cord, in newtons?`, 30, { unit: "N" }, ["The lamp is at rest, so the net force on it is zero.", "Only two forces act: tension up and weight down. They must be equal in size."], r`Equilibrium: tension balances weight.`),
    mc(2, r`Which has more inertia?`, ["A 2 kg ball moving fast", "A 10 kg ball at rest", "They're equal", "Depends on speed"], 1, ["Inertia is resistance to a change in motion. Which property of an object measures it?", "Inertia depends only on mass, not on speed. Compare the masses."], r`Inertia depends only on mass.`),
    mc(3, r`A car moves at a constant 25 m/s on a straight highway. The net force on it is…`, ["forward", "backward", "zero", "equal to its weight"], 2, ["Constant speed in a straight line means constant velocity, so the acceleration is zero.", "By Newton's second law, zero acceleration means the forces balance. What is the net force then?"], r`Constant velocity means equilibrium; engine force balances drag and friction.`, "review"),
  ],
});
