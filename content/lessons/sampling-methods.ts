import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "sampling-methods",
  title: "Sampling methods",
  summary: "Choose random samples with simple random, stratified, cluster and systematic sampling, and recognize convenience and voluntary response samples as biased.",
  minutes: 25,
  objectives: [
    "Select a simple random sample using a random number generator or table.",
    "Describe stratified, cluster and systematic random samples and when each is useful.",
    "Explain why convenience and voluntary response samples are biased.",
  ],
  concepts: [
    { slug: "sampling", name: "Sampling", description: "Choosing part of a population to learn about the whole.", subject: "subj_math" },
  ],
  blocks: [
    def("Simple random sample (SRS)", r`Every group of $n$ individuals has the same chance of being chosen. Label individuals 1 to $N$ and use a random number generator to pick $n$ different labels.`),
    def("Stratified random sample", r`Split the population into groups of similar individuals (strata), such as grade levels, and take an SRS from each. Useful when the strata differ on the variable of interest; it gives more precise estimates.`),
    def("Cluster sample", r`Split the population into groups that each look like the population (clusters), such as homerooms, randomly choose some clusters, and include everyone in them. Useful because it's cheaper and easier.`),
    def("Systematic random sample", r`Choose a random starting point among the first $k$ individuals, then take every $k$th individual on the list.`),
    example(r`A school of 1,200 students (300 per grade) wants opinions on a new schedule.`, [
      [r`\text{stratified: an SRS of 25 from each grade}`, "Grades may differ in opinion."],
      [r`\text{cluster: randomly pick 4 of the 48 homerooms and survey everyone in them}`, "Fast and cheap."],
    ]),
    callout("warning", "Bad samples", r`A convenience sample (whoever is easy to reach) and a voluntary response sample (whoever chooses to respond) are biased: they systematically over-represent some groups. Bigger samples of this kind don't fix the bias.`),
    callout("application", "Where this shows up", r`National polls use stratified, multistage samples; manufacturers use systematic samples from production lines to check quality.`),
    activity("survey-sampling", { title: "Survey a town four different ways", params: { method: "srs", n: 24 } }),
    activity("survey-sampling", {
      title: "Walkthrough: random and non-random samples",
      steps: [
        { title: "Simple random sample", body: "Every group of 24 houses is equally likely. Take 200 samples: the estimates center on the true 50%.", params: { method: "srs", n: 24 } },
        { title: "Stratified", body: "An SRS of 6 from each neighborhood. The neighborhoods differ in opinion, so stratifying gives less variable estimates.", params: { method: "stratified", n: 24 } },
        { title: "Cluster", body: "Pick 2 whole streets (columns) and survey everyone on them: cheap, and each street looks like the town.", params: { method: "cluster", n: 24 } },
        { title: "Convenience", body: "Surveying the nearest houses samples only Hillside, where support is high. The estimates are consistently too high, and a bigger sample doesn't help.", params: { method: "convenience", n: 24 } },
      ],
    }, "watch"),
  ],
  questions: [
    mc(1, r`A radio host asks listeners to call in with their opinions. This is a…`, ["Simple random sample", "Voluntary response sample", "Stratified sample", "Cluster sample"], 1, ["Who decides whether a person is in this sample, the researcher or the listener?", "When people choose themselves by calling in, which type of sample is that?"], r`People choose to respond, typically those with strong opinions.`),
    mc(2, r`A researcher randomly selects 10 city blocks and surveys every household on them. This is a…`, ["Stratified sample", "Cluster sample", "Systematic sample", "Convenience sample"], 1, ["Notice what is chosen at random: individual households or whole groups of them?", "Blocks are chosen at random and everyone in each chosen block is surveyed. Which method samples entire groups?"], r`Whole groups (blocks) are chosen at random.`),
    mc(2, r`Why might a company stratify a customer survey by region?`, ["It's always cheaper", "Regions may differ in satisfaction, and stratifying ensures each is represented", "It removes all bias", "It makes the sample voluntary"], 1, ["Stratifying means dividing the population into groups and sampling from each group.", "Why does it help to make sure every region is represented if regions might feel differently about the company?"], r`Stratifying on a variable related to the response improves precision.`),
    mc(3, r`An online poll gets 50,000 responses. Which is true?`, ["The large size guarantees accuracy", "It may still be badly biased because respondents chose themselves", "It's a simple random sample", "It's a census"], 1, ["Who chose to answer this online poll?", "A large sample reduces random variation, but does it fix bias from people choosing themselves?"], r`Size doesn't fix voluntary response bias.`, "review"),
  ],
});
