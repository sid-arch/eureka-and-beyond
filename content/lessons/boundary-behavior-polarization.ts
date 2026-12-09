import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "boundary-behavior-polarization",
  title: "Boundary behavior of waves and polarization",
  summary: "Predict reflected and transmitted pulses at boundaries, explain phase inversion, and use Malus's law for polarized light.",
  minutes: 30,
  objectives: [
    "Predict reflection at fixed and free ends and at boundaries between media.",
    "Explain when a reflected wave is inverted (a 180° phase shift).",
    "Describe polarization and use Malus's law, I = I₀cos²θ.",
  ],
  concepts: [
    { slug: "waves", name: "Waves", description: "Disturbances that carry energy through a medium or through space without carrying matter along.", subject: "subj_phys" },
  ],
  blocks: [
    def("Reflection at boundaries", r`At a fixed end, a pulse reflects inverted; at a free end, upright. At a junction between strings, part reflects and part transmits. Going into a slower (denser) medium, the reflection is inverted; going into a faster one, it's upright. The transmitted pulse is never inverted, and its frequency stays the same.`),
    def("Light's version", r`Light reflecting off a medium with a higher index of refraction gets a 180° phase shift, which is key to thin-film colors.`),
    def("Polarization", r`Only transverse waves can be polarized. A polarizer passes only the component of the electric field along its axis. Unpolarized light loses half its intensity through the first polarizer; after that, Malus's law gives $I = I_0\cos^2\theta$ for the angle $\theta$ between the light's polarization and the next axis.`),
    example(r`100 W/m² of unpolarized light passes two polarizers at 60° to each other`, [
      [r`I_1 = \tfrac{100}{2} = 50\ \text{W/m}^2`, ""],
      [r`I_2 = 50\cos^2 60° = 12.5\ \text{W/m}^2`, ""],
    ]),
    callout("note", "Glare", r`Light reflecting off water is partly polarized horizontally, completely so at Brewster's angle, $\tan\theta_B = n$ (about 53° for water). Polarized sunglasses block horizontal polarization.`),
    callout("application", "Where this shows up", r`LCD screens, 3D movie glasses, photographers' filters, and the proof that sound (longitudinal) can't be polarized while light can.`),
    activity("pulse-boundary", { title: "Send a pulse into a boundary: inverted or upright?", params: { boundary: "fixed" } }),
    activity("pulse-boundary", {
      title: "Walkthrough: four boundaries, one rule",
      steps: [
        { title: "Fixed end", body: "The end can't move, so the string pulls it back down: the reflected pulse comes back inverted at full height.", params: { boundary: "fixed" } },
        { title: "Free end", body: "A ring sliding on a pole overshoots and the pulse reflects upright.", params: { boundary: "free" } },
        { title: "Into a slower, heavier string", body: "Part reflects inverted and part transmits upright. The transmitted pulse is narrower because the wave is slower there.", params: { boundary: "junction", speedRatio: 0.5 } },
        { title: "Into a faster, lighter string", body: "Now the reflection is upright. The transmitted pulse is never inverted in either case.", params: { boundary: "junction", speedRatio: 2 } },
      ],
    }, "watch"),
    activity("polarizers", { title: "Rotate polarizers and test Malus's law", params: { intensity: 100, angle: 60, middle: false } }),
    activity("polarizers", {
      title: "Walkthrough: crossed polarizers and the surprise third one",
      steps: [
        { title: "The example: 60°", body: "100 W/m² of unpolarized light drops to 50 W/m² through the first polarizer, then to 50 cos²60° = 12.5 W/m².", params: { intensity: 100, angle: 60, middle: false } },
        { title: "Crossed polarizers", body: "At 90° nothing gets through: the light leaving the first polarizer has no field component along the second axis.", params: { intensity: 100, angle: 90, middle: false } },
        { title: "Add a polarizer in between", body: "Insert a third polarizer at 45° between the crossed pair and light gets through again: 50 × cos²45° × cos²45° = 12.5 W/m².", params: { intensity: 100, angle: 90, middle: true, middleAngle: 45 } },
      ],
    }, "watch"),
  ],
  questions: [
    num(2, r`Polarized light of 80 W/m² meets a polarizer at 30° to its polarization. Find the transmitted intensity.`, 60, { unit: "W/m²" }, ["For already-polarized light passing a polarizer, use Malus's law: $I = I_0\\cos^2\\theta$.", "Here $\\cos 30° = \\frac{\\sqrt3}{2}$, so $\\cos^2 30° = 0.75$. Multiply by 80 W/m²."], r`$80\cos^2 30° = 80(0.75)$.`),
    mc(2, r`A pulse travels from a light rope into a heavy rope. The reflected pulse is…`, ["upright", "inverted", "absent", "faster"], 1, ["At a boundary, the reflected pulse's orientation depends on whether the second medium is slower (heavier) or faster (lighter).", "A heavy rope acts like a nearly fixed end. How does a pulse reflect from a fixed end?"], r`Slower medium: inverted reflection.`),
    mc(2, r`Two polarizers are crossed at 90°. The light that gets through is…`, ["half", "a quarter", "none", "all"], 2, ["Light leaving the first polarizer is polarized along its axis. Apply Malus's law at the second: $I = I_0\\cos^2\\theta$.", "The angle between the axes is 90°. What is $\\cos^2 90°$?"], r`$\cos 90° = 0$.`),
    mc(3, r`Which wave cannot be polarized?`, ["light", "radio waves", "a wave on a string", "sound in air"], 3, ["Polarization means restricting the direction of oscillation perpendicular to travel. Which kind of wave has such a direction to restrict?", "Only transverse waves can be polarized. Which wave in the list is longitudinal, oscillating along its direction of travel?"], r`Sound in air is longitudinal.`, "review"),
  ],
});
