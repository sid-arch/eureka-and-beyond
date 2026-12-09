import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "thin-film-interference",
  title: "Thin-film interference",
  summary: "Explain the colors of soap bubbles and oil slicks, account for phase shifts on reflection, and design anti-reflective coatings.",
  minutes: 35,
  objectives: [
    "Identify phase shifts when light reflects from a higher-index medium.",
    "Find constructive and destructive conditions for thin films.",
    "Compute anti-reflective coating thickness, t = λ/(4n).",
  ],
  concepts: [
    { slug: "waves", name: "Waves", description: "Disturbances that carry energy through a medium or through space without carrying matter along.", subject: "subj_phys" },
  ],
  formulas: ["interference"],
  blocks: [
    def("Two reflections", r`Light reflects from both the top and bottom surfaces of a thin film. The bottom ray travels an extra $2t$ inside the film, where the wavelength is $\frac{\lambda}{n}$. Each reflection off a higher-index medium adds a half-wavelength shift.`),
    def("Conditions (near-normal incidence)", r`If exactly one reflection is shifted (a soap film in air, oil on water): constructive when $2nt = (m + \frac12)\lambda$, destructive when $2nt = m\lambda$. If both or neither are shifted (a coating on glass): swap the two conditions.`),
    example(r`A soap film (n = 1.33), 100 nm thick, in air`, [
      [r`2nt = (m + \tfrac12)\lambda \Rightarrow \lambda = \tfrac{4nt}{2m + 1}`, "Only the top reflection is shifted."],
      [r`m = 0:\ \lambda = 4(1.33)(100) = 532\ \text{nm}`, "The film looks green."],
    ]),
    example(r`An anti-reflective coating (n = 1.38) on glass (n = 1.5) for 550 nm`, [
      [r`2nt = \tfrac{\lambda}{2} \Rightarrow t = \tfrac{\lambda}{4n}`, "Both reflections are shifted; we want destructive interference."],
      [r`t = \tfrac{550}{4(1.38)} \approx 99.6\ \text{nm}`, ""],
    ]),
    callout("application", "Where this shows up", r`Camera lenses and eyeglasses use anti-reflective coatings; peacock feathers, butterfly wings and oil slicks get their shimmering colors from thin layers.`),
    activity("thin-film", { title: "Thin films: change the thickness and watch the reflected colour", params: { setup: "soap", thickness: 100, index: 1.33 } }),
    activity("thin-film", {
      title: "Walkthrough: phase shifts decide the colour",
      steps: [
        { title: "A very thin soap film looks dark", body: "At almost zero thickness the two reflections cancel, because only the top one is shifted by half a wavelength.", params: { setup: "soap", thickness: 10, index: 1.33 } },
        { title: "The example: 100 nm soap film", body: "With one phase shift, 2nt = (m + ½)λ is bright. For m = 0, λ = 4(1.33)(100) = 532 nm: the film reflects green most strongly.", params: { setup: "soap", thickness: 100, index: 1.33 } },
        { title: "Thicker films, repeating colours", body: "At 500 nm thick several orders fit in the visible range, so the colour is a mix and the bands in the strip repeat.", params: { setup: "soap", thickness: 500, index: 1.33 } },
        { title: "Anti-reflective coating", body: "On glass both reflections are shifted, so the conditions swap: t = λ/(4n) = 550/(4 × 1.38) ≈ 100 nm cancels the middle of the spectrum.", params: { setup: "coating", thickness: 100, index: 1.38 } },
      ],
    }, "watch"),
  ],
  questions: [
    num(2, r`Find the thinnest coating (n = 1.25) on glass that cancels reflected 600 nm light.`, 120, { unit: "nm" }, ["Count phase shifts: air→coating (1 to 1.25) and coating→glass (1.25 to about 1.5) both go to higher n, so both reflections shift.", "With equal shifts, cancellation needs a path difference $2t = \\frac{\\lambda}{2n}$, so $t = \\frac{\\lambda}{4n}$. Substitute 600 nm and n = 1.25."], r`$\frac{600}{4(1.25)}$.`),
    num(3, r`A soap film (n = 1.33) in air strongly reflects 665 nm light at its thinnest. Find its thickness, to the nearest nm.`, 125, { tolerance: 1, unit: "nm" }, ["Count phase shifts: only the top surface (air→film) reflection is shifted by half a wavelength; film→air is not.", "With one shift, the thinnest film for constructive reflection has $2t = \\frac{\\lambda}{2n}$, so $t = \\frac{\\lambda}{4n}$.", "Evaluate $\\frac{665}{4(1.33)}$ and round to the nearest nm."], r`$t = \frac{\lambda}{4n} = \frac{665}{5.32}$.`),
    mc(2, r`A soap film gets so thin (t ≪ λ) that it looks black just before popping. Why?`, ["It absorbs light", "The single phase shift makes the two reflections cancel", "It's too thin to reflect", "It turns opaque"], 1, ["Compare the phase shifts of the two reflections: front surface (air→soap) and back surface (soap→air).", "As t → 0 the extra path 2t vanishes, so only the phase shifts matter. With exactly one half-wavelength shift, do the reflections reinforce or cancel?"], r`With $t \to 0$, only the half-wavelength shift remains: destructive.`),
    mc(3, r`Oil (n = 1.45) floats on water (n = 1.33). How many reflections get a phase shift?`, ["0", "1", "2", "3"], 1, ["A reflection gets a half-wavelength phase shift only when light goes to a medium of higher index.", "Check each surface: air (1.00) to oil (1.45), then oil (1.45) to water (1.33). Which boundaries go to a higher n?"], r`Only the top (air to oil); oil to water goes to a lower index.`, "review"),
  ],
});
