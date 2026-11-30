Checked 74 lessons; changed 4 lessons; 4 errors fixed.

Questions: 296 solved independently, 0 answer keys wrong (fixed), 4 other errors fixed; 1 data values source-checked; 5 items for human review.

Method: I read every lesson in full. I solved all 296 questions (166 num, 130 mc) myself and then compared each with its key (C). I recomputed all 166 numeric keys with a sympy script (/tmp/a06/recompute.py) that checks each value against the stored tolerance: 166/166 pass (A). I also recomputed the worked-example numbers, for example 8/(9π) = 0.283, (500/π)^(1/3) = 5.42, 20 + 70(4/7)² = 42.86, 2·12·6 = 144, 7π/15 and 8π/15 (C/A). For three activity tips, I read the simulation source to confirm what they claim: right-endpoint slices in volume-slicing (9π with 8 discs), the orange secant and green tangent in tangent-line, and the function lists in derivative-graph and accumulation.

## Fixes

### straight-line-motion
- The mc question "At t = 2.5, is the particle speeding up or slowing down?" did not say which particle, so it fails in review sessions. I added "A particle has position s(t) = t³ − 6t² + 9t." to the prompt. Check (C): v(2.5) = 3(1.5)(−0.5) < 0 and a(2.5) = 3 > 0, so the key "Slowing down" (index 1) is still correct.

### optimization-intro
- Q4 ("For a 12 × 12 sheet, what is the volume of the box when x = 3?") did not define x or the box. The prompt now says the box is made by cutting x-by-x squares from the corners and folding up the sides. Check (C): 3·6·6 = 108, and the key is unchanged.

### solving-optimization
- An application callout said real cans are taller than 2r "because the top and bottom use thicker metal". That presents one contributing reason as the only one, so I changed it to "partly because". (H: this is a judgment call.)

### average-value
- An objective (plain text) used the LaTeX-style "f_avg". It now reads "Compute the average value (1/(b − a)) ∫ₐᵇ f(x) dx."

## Data values
- Carbon-14 half-life of 5,730 years (exponential-models-de): checked against NIST J. Res. 109(2), https://nvlpubs.nist.gov/nistpubs/jres/109/2/j92cur.pdf, which gives the physical half-life as (5730 ± 40) a (S). The answer 2^(−2000/5730) = 0.7851 checks out (A).
- e ≈ 2.71828, g = 9.8 m/s² and 32 ft/s² (h = −16t²): checked from knowledge only.

## Checks
- `npm run -s content:check`: "Outlines: 24 courses, 219 units, 1156 planned lessons. Lesson sources: 634." with no errors.
- katex-check: 19676 math segments, 0 problems.

## Uncertain / for a human
1. solving-optimization can callout: the "partly because" wording (see above). The real reasons cans are taller than 2r are debated, so a teacher may prefer a different phrasing.
2. connecting-f-derivatives callout: "a recession starts when growth turns negative" is a simplification of how recessions are dated (NBER uses a peak in activity; the common rule of thumb is two quarters of negative GDP growth). I left it unchanged.
3. interpreting-accumulation callout: "the reservoir is fullest exactly when net inflow turns from positive to negative" is strictly true only for a relative maximum. The absolute maximum could fall at an endpoint. I left it unchanged.
4. sketching-slope-fields callout: wind maps and current charts are really direction (vector) fields, not slope fields of dy/dx = f(x, y). This is a loose analogy and I left it unchanged.
5. disc-method callout lists "3D printers" among machines that make objects of revolution. That is loosely true: they can make such objects but are not specific to them. I left it unchanged.

Not checked: none. Every lesson in a06.txt was checked. Evidence log: /home/claude/audit/a06-log.tsv.
