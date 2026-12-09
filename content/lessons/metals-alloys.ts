import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "metals-alloys",
  title: "Structure of metals and alloys",
  summary: "Explain metallic properties with the electron-sea model, and distinguish substitutional and interstitial alloys and their effects on properties.",
  minutes: 25,
  objectives: [
    "Use the electron-sea model to explain conductivity, malleability and luster.",
    "Distinguish substitutional and interstitial alloys.",
    "Predict how alloying changes hardness and malleability.",
  ],
  concepts: [
    { slug: "chemical-bonding", name: "Chemical bonding", description: "Ionic, covalent and metallic bonds and the shapes and polarity of molecules.", subject: "subj_chem" },
  ],
  blocks: [
    def("Electron sea", r`Metal atoms release valence electrons into a shared, delocalized "sea" around a lattice of cations. Mobile electrons conduct heat and electricity; layers can slide without breaking bonds, so metals are malleable and ductile.`),
    def("Alloys", r`Substitutional alloys replace host atoms with similar-sized ones (brass: Zn in Cu). Interstitial alloys fit much smaller atoms into the gaps (steel: C in Fe). Either way, the different atoms disrupt the sliding of layers, so alloys are harder and less malleable than the pure metal.`),
    example(r`Why is steel harder than iron?`, [
      [r`\text{small C atoms fill gaps between Fe atoms}`, "Layers can't slide as easily, and the C–Fe interactions add strength."],
    ]),
    callout("application", "Where this shows up", r`Stainless steel (Cr and Ni added), bronze, solder, and gold jewelry alloyed with copper so it doesn't bend.`),
    activity("metal-alloy", {"title": "Slide metal layers, then alloy them", "steps": [{"title": "Electron sea", "body": "A pure metal: cations in a sea of mobile electrons. Turn on the voltage and the electrons drift, carrying current.", "params": {"kind": "pure", "force": 0, "voltage": true}}, {"title": "Malleable", "body": "A small push makes the layers of a pure metal slide over each other without breaking the metallic bonding.", "params": {"kind": "pure", "force": 1.5, "voltage": false}}, {"title": "Substitutional alloy", "body": "Replace 15% of the atoms with similar-sized ones (like Zn in brass). The same push no longer makes the layers slip.", "params": {"kind": "substitutional", "fraction": 15, "force": 1.5}}, {"title": "Interstitial alloy", "body": "Small atoms in the gaps (like C in steel) pin the layers even more strongly. Find the push needed to make them slip.", "params": {"kind": "interstitial", "fraction": 15, "force": 1.5}}]}),
  ],
  questions: [
    mc(2, r`Brass (copper and zinc of similar size) is…`, ["interstitial", "substitutional", "ionic", "a compound"], 1, ["Similar-sized atoms can replace each other in the lattice; small atoms fit in the gaps.", "Cu and Zn atoms are about the same size. Does zinc replace copper atoms or squeeze between them?"], r`Zn takes Cu's places.`),
    mc(2, r`Metals conduct electricity because…`, ["ions move", "valence electrons are delocalized", "they're polar", "of hydrogen bonding"], 1, ["What in a metal is free to move through the whole lattice?", "In the electron-sea model the cations stay in fixed positions. So what carries charge through the metal?"], r`Electron sea.`),
    mc(2, r`Adding carbon to iron makes it…`, ["softer", "harder and less malleable", "a better conductor", "ionic"], 1, ["Small carbon atoms sit in the gaps between iron atoms. What does that do to layers sliding past each other?", "Malleability depends on layers of atoms slipping past each other. If slipping is harder, how does the metal behave?"], r`Interstitial atoms block slipping.`),
    mc(3, r`Which property is NOT explained by the electron-sea model?`, ["conductivity", "malleability", "luster", "brittleness"], 3, ["The electron-sea model explains properties of metals: delocalized electrons and layers that can slide.", "Check each choice: is it a property metals actually show? A model can't explain a property metals don't have."], r`Metals aren't brittle.`, "review"),
  ],
});
