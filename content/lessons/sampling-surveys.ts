import { activity, callout, def, example, lesson, mc, text } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "sampling-surveys",
  title: "Sampling and surveys",
  summary: "Distinguish populations from samples, compare sampling methods, recognize bias, and tell surveys, observational studies and experiments apart.",
  minutes: 25,
  objectives: [
    "Distinguish a population, a sample, a parameter and a statistic.",
    "Describe random, stratified, cluster, systematic and convenience samples.",
    "Identify sources of bias and distinguish surveys, observational studies and experiments.",
  ],
  concepts: [
    { slug: "sampling", name: "Sampling", description: "Choosing part of a population to learn about the whole.", subject: "subj_math" },
  ],
  blocks: [
    def("Population and sample", r`The population is the entire group of interest; a sample is the part you actually measure. A number describing the population is a parameter; the same number computed from a sample is a statistic, which estimates it.`),
    def("Sampling methods", r`Simple random: every group of size n is equally likely. Stratified: split into groups (strata) and randomly sample each. Cluster: randomly choose whole groups. Systematic: every kth member. Convenience: whoever is easy to reach (usually biased).`),
    text(r`Bias is a systematic error that pushes results in one direction. Common sources: undercoverage (some groups can't be selected), nonresponse (selected people don't answer), voluntary response (only people with strong opinions reply), and leading question wording.`),
    example(r`A school wants students' opinion on lunch. Evaluate: surveying the first 50 students in the lunch line.`, [
      [r`\text{convenience sample}`, "Students who skip lunch or come late are left out: undercoverage."],
      [r`\text{better: stratified random by grade}`, "Randomly select students from each grade's roster."],
    ]),
    def("Study types", r`A survey asks questions. An observational study measures without intervening. An experiment randomly assigns treatments, which is the only design that can show cause and effect.`),
    callout("application", "Where this shows up", r`Election polls, product reviews, medical trials and census planning all depend on good sampling. A large biased sample is worse than a small random one.`),
    activity("sampling-school", {"title": "Compare sampling methods on a school of 100", "params": {"method": "random", "n": 20}, "steps": [{"title": "Parameter and statistic", "body": "The red line is the true proportion p for all 100 students; one sample gives p̂.", "params": {"method": "random", "n": 20}}, {"title": "Random samples", "body": "Draw 50 random samples: the p̂ values center on p.", "params": {"method": "random", "n": 20}}, {"title": "Convenience bias", "body": "Asking the students nearest the cafeteria over-samples 9th graders: p̂ is too low every time.", "params": {"method": "convenience", "n": 20}}, {"title": "Stratified", "body": "Sampling each grade equally keeps the center right and narrows the spread.", "params": {"method": "stratified", "n": 20}}]}),
  ],
  questions: [
    mc(1, r`A poll of 1,000 voters finds 52% support. The 52% is a…`, ["parameter", "statistic", "population", "census"], 1, ["Does the 52% describe everyone, or only the 1,000 people who were asked?", "A number computed from a sample has a different name from a number describing the whole population."], r`It describes the sample.`),
    mc(2, r`A radio host asks listeners to call in their opinion. What's the main problem?`, ["Too small", "Voluntary response bias", "Stratification", "Nothing"], 1, ["Who decides whether to be in this sample: the host or the listeners?", "Would the callers represent all listeners? Think about who is most likely to bother calling in."], r`Only people with strong opinions call.`),
    mc(2, r`Choosing 20 students at random from each grade is…`, ["Simple random", "Stratified random", "Cluster", "Systematic"], 1, ["The students are first split into groups (grades), then sampled randomly inside each group.", "Which sampling method guarantees every subgroup is represented by sampling randomly inside each one?"], r`Random within each stratum (grade).`),
    mc(3, r`Which study can establish that a new fertilizer causes taller plants?`, ["Survey of farmers", "Observational study of farms", "Randomized experiment with control plots", "Convenience sample of gardens"], 2, ["Cause and effect needs the researcher to control who gets the treatment.", "Which option assigns the fertilizer at random and compares with plots that don't get it?"], r`Random assignment controls for other variables.`, "review"),
  ],
});
