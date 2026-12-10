import { activity, callout, def, example, lesson, mc, num, text } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "permutations-combinations",
  title: "Permutations and combinations",
  summary: "Count arrangements with factorials and permutations, count selections with combinations, decide whether order matters, and use counting to find probabilities.",
  minutes: 30,
  objectives: [
    "Use factorials and the counting principle to count arrangements.",
    "Distinguish permutations (order matters) from combinations (order doesn't) and compute each.",
    "Use permutations and combinations to compute probabilities.",
  ],
  concepts: [
    { slug: "counting", name: "Counting principles", description: "Factorials, permutations and combinations.", subject: "subj_math" },
  ],
  formulas: ["permutations-combinations"],
  blocks: [
    def("Factorial", r`$n! = n(n - 1)(n - 2)\cdots 1$, the number of ways to arrange $n$ distinct items in a row. $5! = 120$, and by definition $0! = 1$.`),
    def("Permutations", r`Ordered arrangements of $r$ items chosen from $n$: $ {}_nP_r = \frac{n!}{(n - r)!}$. Choosing a president, vice president and secretary from 10 people: $ {}_{10}P_3 = 10 \cdot 9 \cdot 8 = 720$.`),
    def("Combinations", r`Unordered selections: $ {}_nC_r = \frac{n!}{r!(n - r)!}$. Choosing a 3-person committee from 10: $ {}_{10}C_3 = \frac{720}{3!} = 120$. Each committee corresponds to $3! = 6$ ordered lists, so we divide by 6.`),
    text(r`The key question is: would swapping two chosen items give a different result? Race finishes, passwords and officer roles: yes, so permutations. Teams, pizza toppings and lottery picks: no, so combinations.`),
    example(r`How many 4-digit PINs have no repeated digits?`, [
      [r`{}_{10}P_4 = 10 \cdot 9 \cdot 8 \cdot 7 = 5040`, "Order matters: 1234 and 4321 are different PINs."],
    ]),
    example(r`A 5-card hand is dealt from 52 cards. What is the probability all 5 are hearts?`, [
      [r`{}_{13}C_5 = 1287`, "Ways to choose 5 hearts."],
      [r`{}_{52}C_5 = 2{,}598{,}960`, "All possible hands."],
      [r`P = \tfrac{1287}{2598960} \approx 0.000495`, "About 1 in 2,020."],
    ]),
    callout("warning", "Repetition changes things", r`The formulas assume no repetition. If repetition is allowed (like a PIN where digits may repeat), use the counting principle: $10^4 = 10{,}000$.`),
    callout("application", "Where this shows up", r`Password strength, lottery odds, scheduling tournaments, and genetics (combinations of alleles) all rely on counting.`),
    activity("permutations-combinations", {
      title: "List arrangements and group them",
      params: { n: 4, r: 2, order: true },
      steps: [
        { title: "Order matters", body: "Choosing 2 of 4 letters in order: 4 × 3 = 12 permutations.", params: { n: 4, r: 2, order: true } },
        { title: "Order doesn't matter", body: "AB and BA are the same group, so there are 12 / 2! = 6 combinations.", params: { n: 4, r: 2, order: false } },
        { title: "Bigger groups", body: "Choosing 3 of 5: 60 permutations, but each group has 3! = 6 orders, so 10 combinations.", params: { n: 5, r: 3, order: true } },
      ],
    }),
  ],
  questions: [
    num(1, r`Evaluate $6!$.`, 720, {}, ["$6!$ means the product of whole numbers from 6 down to 1.", "Compute $6 \\times 5 \\times 4 \\times 3 \\times 2 \\times 1$."], r`$720$.`),
    num(2, r`In how many ways can 1st, 2nd and 3rd place be awarded among 8 runners?`, 336, {}, ["Order matters, since 1st, 2nd and 3rd are different places: use a permutation.", "Compute ${}_8P_3 = 8 \\cdot 7 \\cdot 6$."], r`$ {}_8P_3 = 8 \cdot 7 \cdot 6 = 336$.`),
    num(2, r`How many ways can 4 toppings be chosen from 9?`, 126, {}, ["Order doesn't matter for toppings, so use a combination.", "Compute ${}_9C_4 = \\frac{9 \\cdot 8 \\cdot 7 \\cdot 6}{4!}$."], r`$ {}_9C_4 = \frac{9 \cdot 8 \cdot 7 \cdot 6}{24} = 126$.`),
    mc(2, r`Choosing a team captain and co-captain from 15 players is a…`, ["Combination", "Permutation", "Neither", "Factorial only"], 1, ["Are the roles different?", "Would \"Ana captain, Ben co-captain\" be a different outcome from \"Ben captain, Ana co-captain\"? If so, order matters."], r`The roles differ, so order matters: a permutation ($ {}_{15}P_2 = 210$).`),
    num(3, r`A committee of 3 is chosen at random from 5 girls and 4 boys. What is the probability all 3 are girls? Enter a fraction or decimal.`, 10 / 84, { tolerance: 1e-3 }, ["Probability = (ways to choose 3 girls) ÷ (ways to choose any 3 people).", "Compute ${}_5C_3$ and ${}_9C_3$, then divide."], r`$\frac{10}{84} = \frac{5}{42} \approx 0.119$.`, "review"),
    num(3, r`How many different arrangements of the letters in LEVEL are there?`, 30, {}, ["LEVEL has 5 letters, but L and E each appear twice, so swapping them gives no new arrangement.", "Divide 5! by the arrangements of the repeated letters: 2! for L and 2! for E."], r`$\frac{5!}{2!\,2!} = \frac{120}{4} = 30$.`, "review"),
  ],
});
