import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "experimental-design-selection",
  title: "Selecting an experimental design",
  summary: "Choose between completely randomized, randomized block and matched pairs designs, and describe how to carry out each with random assignment.",
  minutes: 25,
  objectives: [
    "Describe a completely randomized design and how to randomize.",
    "Choose a blocking variable and describe a randomized block design.",
    "Explain when a matched pairs design is most effective.",
  ],
  concepts: [
    { slug: "study-design", name: "Study design", description: "How data are produced (sample surveys, observational studies, experiments) and what conclusions each design supports.", subject: "subj_math" },
  ],
  blocks: [
    def("Completely randomized design", r`All units are assigned to treatments completely at random, for example by drawing numbered slips or using a random number generator to pick half the units for treatment A.`),
    def("Randomized block design", r`First form blocks of units that are similar on a variable expected to affect the response; then randomly assign treatments within each block. Blocking reduces variability, making treatment differences easier to detect.`),
    def("Matched pairs", r`Pairs of very similar units (or each unit used twice, in random order) get the two treatments. Analyze the differences within each pair.`),
    example(r`Comparing two tire brands for wear`, [
      [r`\text{completely randomized: assign brands to 20 cars at random}`, "Car-to-car differences in driving add noise."],
      [r`\text{matched pairs: put one of each brand on each car, sides chosen at random}`, "Each car's driving affects both brands equally."],
      [r`\text{matched pairs is better here}`, ""],
    ]),
    callout("tip", "Choosing a blocking variable", r`Block on a variable that you expect to affect the response (age, soil type, initial fitness), not one you're studying.`),
    callout("application", "Where this shows up", r`Agricultural field trials block by field location; taste tests use matched pairs, with each taster trying both products in random order.`),
    activity("random-assignment", { title: "Compare completely randomized, block and matched pairs designs", params: { design: "block", effect: 5, lurking: 30 } }),
    activity("random-assignment", {
      title: "Walkthrough: which design is most precise?",
      steps: [
        { title: "Completely randomized", body: "Run 300 experiments. Unbiased, but chance imbalances in fitness make the estimates spread widely.", params: { design: "random", effect: 5, lurking: 30 } },
        { title: "Randomized block", body: "Randomizing within a less-fit and a more-fit block keeps the groups balanced: the spread shrinks.", params: { design: "block", effect: 5, lurking: 30 } },
        { title: "Matched pairs", body: "Blocks of two very similar subjects give the smallest spread.", params: { design: "pairs", effect: 5, lurking: 30 } },
      ],
    }, "watch"),
  ],
  questions: [
    mc(1, r`Why block in an experiment?`, ["To avoid randomization", "To reduce the variability due to a known source", "To create a placebo", "To increase bias"], 1, ["A block is a group of experimental units that are similar in a way expected to affect the response.", "If treatments are compared within groups of similar units, what happens to the variation caused by that known source?"], r`Comparisons happen within similar units.`),
    mc(2, r`A study of a reading program suspects that prior reading level matters. A good design blocks on…`, ["The program", "Prior reading level", "Student ID", "Test date"], 1, ["Block on a variable you expect to affect the response, but that isn't the treatment.", "Which option is something the researchers think could change reading results on its own?"], r`Block on the variable expected to affect the response.`),
    mc(2, r`Each subject tries two keyboards in random order. This is…`, ["Completely randomized", "Matched pairs", "Observational", "Cluster sampling"], 1, ["How many treatments does each subject receive?", "When each subject serves as their own comparison, receiving both treatments in random order, what is the design called?"], r`Each subject receives both treatments.`),
    mc(3, r`In a block design with blocks for men and women, how is randomization done?`, ["Once, across everyone", "Separately within each block", "Not at all", "Only for women"], 1, ["Blocks are formed first, based on a variable like sex that might affect the response.", "The goal is to compare treatments within similar units. Where should the random assignment of treatments happen?"], r`Random assignment happens within each block.`, "review"),
  ],
});
