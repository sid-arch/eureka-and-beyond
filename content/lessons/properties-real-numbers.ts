import { activity, callout, def, example, lesson, mc, short, text } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "properties-real-numbers",
  title: "Properties of real numbers",
  summary: "Name and use the commutative, associative, distributive, identity and inverse properties to justify each step of a simplification.",
  minutes: 20,
  objectives: [
    "State the commutative, associative, distributive, identity and inverse properties.",
    "Identify which property justifies a given step.",
    "Use properties to simplify expressions and compute mentally, and recognize which operations they do not apply to.",
  ],
  concepts: [
    { slug: "field-properties", name: "Properties of real numbers", description: "Commutative, associative, distributive, identity and inverse properties.", subject: "subj_math" },
    { slug: "distributive-property", name: "Distributive property", description: "a(b + c) = ab + ac: multiplication distributes over addition and subtraction.", subject: "subj_math" },
  ],
  blocks: [
    text(r`Algebra moves are not tricks. Each step in simplifying an expression is allowed by one of a few basic properties that hold for every real number. Naming them lets you explain why your work is correct, which is the start of proof.`),
    def("Commutative properties", r`Order doesn't matter: $a + b = b + a$ and $ab = ba$.`),
    def("Associative properties", r`Grouping doesn't matter: $(a + b) + c = a + (b + c)$ and $(ab)c = a(bc)$.`),
    def("Distributive property", r`$a(b + c) = ab + ac$. It connects multiplication with addition.`),
    def("Identity and inverse properties", r`Additive identity: $a + 0 = a$. Multiplicative identity: $a \cdot 1 = a$. Additive inverse: $a + (-a) = 0$. Multiplicative inverse: $a \cdot \frac{1}{a} = 1$ for $a \ne 0$.`),
    callout("warning", "Subtraction and division", r`Subtraction and division are not commutative or associative: $8 - 3 \ne 3 - 8$ and $(16 \div 4) \div 2 = 2$ while $16 \div (4 \div 2) = 8$. Rewrite subtraction as adding the opposite before rearranging terms.`),
    example(r`Justify each step: $4 + 3x + 6 = 3x + 10$`, [
      [r`3x + 4 + 6`, "Commutative property of addition."],
      [r`3x + (4 + 6)`, "Associative property of addition."],
      [r`3x + 10`, "Simplify (arithmetic)."],
    ]),
    example(r`Compute $25 \cdot 37 \cdot 4$ mentally`, [
      [r`25 \cdot 4 \cdot 37`, "Commutative property of multiplication."],
      [r`(25 \cdot 4) \cdot 37 = 100 \cdot 37`, "Associative property."],
      [r`3700`, ""],
    ]),
    example(r`Justify: $5(x + 2) - 5x = 10$`, [
      [r`5x + 10 - 5x`, "Distributive property."],
      [r`5x + (-5x) + 10`, "Commutative property (after writing − as + opposite)."],
      [r`0 + 10 = 10`, "Additive inverse, then additive identity."],
    ]),
    callout("application", "Where this shows up", r`Cashiers group coins to make round numbers, and spreadsheets and computer algebra systems rearrange expressions using exactly these rules. Computer floating-point arithmetic rounds every result, so it is not perfectly associative, and it is why typing 0.1 + 0.2 can give 0.30000000000000004.`),
    activity("real-properties", {"title": "See the properties of real numbers", "params": {"mode": "distributive", "a": 3, "b": 4, "c": 5}, "steps": [{"title": "Commutative", "body": "3 rows of 5 and 5 rows of 3 are the same dots turned: 3 × 5 = 5 × 3.", "params": {"mode": "commutative", "a": 3, "b": 5}}, {"title": "Associative", "body": "(2 + 3) + 4 and 2 + (3 + 4) are the same total length.", "params": {"mode": "associative", "a": 2, "b": 3, "c": 4}}, {"title": "Distributive", "body": "3(4 + 5) = 3 · 4 + 3 · 5: one rectangle split into two. Handy for mental math.", "params": {"mode": "distributive", "a": 3, "b": 4, "c": 5}}, {"title": "Identity and inverse", "body": "Adding 0 and multiplying by 1 change nothing; a + (−a) = 0 and a · (1/a) = 1.", "params": {"mode": "identity", "a": 4}}, {"title": "Not for subtraction", "body": "8 − 3 ≠ 3 − 8: subtraction is not commutative.", "params": {"mode": "counter", "a": 8, "b": 3}}]}),
  ],
  questions: [
    mc(1, r`Which property is shown by $7 \cdot (2 \cdot x) = (7 \cdot 2) \cdot x$?`, ["Commutative", "Associative", "Distributive", "Identity"], 1,
      ["Compare the two sides: what moved and what stayed the same?", "Commutative changes the order; associative changes the grouping (parentheses)."], r`The grouping changed, so it is the associative property of multiplication.`),
    mc(1, r`Which property is shown by $-9 + 9 = 0$?`, ["Additive identity", "Additive inverse", "Multiplicative inverse", "Commutative"], 1,
      ["Identity properties keep a number unchanged; inverse properties bring it back to the identity (0 or 1).", "Here a number plus its opposite gives 0."], r`Adding a number and its opposite gives 0: the additive inverse property.`),
    mc(2, r`Which property is shown by $\frac{3}{5} \cdot \frac{5}{3} = 1$?`, ["Multiplicative identity", "Multiplicative inverse", "Commutative", "Associative"], 1,
      ["Look at how $\\frac{3}{5}$ and $\\frac{5}{3}$ are related.", "What do you get when you multiply a number by its reciprocal?"], r`A number times its reciprocal is 1: the multiplicative inverse property.`),
    mc(2, r`Which equation is false for some real numbers?`, [r`$a + b = b + a$`, r`$a - b = b - a$`, r`$a(b + c) = ab + ac$`, r`$a \cdot 1 = a$`], 1,
      ["An equation false for some values needs just one counterexample.", "Try a = 5, b = 2 in each equation."], r`$5 - 2 = 3$ but $2 - 5 = -3$. Subtraction is not commutative.`),
    mc(2, r`In simplifying $2(3x) = 6x$, which property is used?`, ["Distributive", "Associative property of multiplication", "Commutative property of addition", "Multiplicative identity"], 1,
      ["Is there any addition inside the parentheses, or only multiplication?", "$2(3x) = 2 \\cdot (3 \\cdot x)$. Which property lets you regroup it as $(2 \\cdot 3) \\cdot x$?"], r`$2 \cdot (3 \cdot x) = (2 \cdot 3) \cdot x = 6x$: regrouping factors is the associative property. No addition is involved, so it isn't distributive.`),
    short(3, r`Use properties to simplify $8 + 6y - 8 + y$.`, ["7y"], ["Use the commutative property to put like terms next to each other.", "Rearrange so the 8 and −8 are together, and the y-terms are together."], r`$(8 - 8) + (6y + y) = 0 + 7y = 7y$.`, "review"),
    mc(3, r`A student says $(24 \div 6) \div 2 = 24 \div (6 \div 2)$ by the associative property. Is she right?`, ["Yes", "No; the left side is 2 and the right side is 8", "No; the left side is 8 and the right side is 2", "Yes, because both equal 4"], 1,
      ["The associative property holds for addition and multiplication. Does it hold for division?", "Evaluate both sides, parentheses first: $24 \\div 6$ on the left, $6 \\div 2$ on the right."], r`$(24 \div 6) \div 2 = 4 \div 2 = 2$ and $24 \div (6 \div 2) = 24 \div 3 = 8$. Division is not associative.`, "review"),
  ],
});
