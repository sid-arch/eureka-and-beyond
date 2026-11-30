Checked 55 lessons; changed 4 lessons; 4 errors fixed.

Questions: 290 solved independently, 0 answer keys wrong (fixed), 4 other errors fixed; 0 data values source-checked; 7 items for human review.

Method: I read every file in full. I solved every practice question from its prompt before looking at the key. Integer answers I worked by hand (C). All decimal, trig, π, radical and combinatorial results in examples and questions I recomputed in Python (A), and checked the tolerances against the rounded values. This group (geometry, probability, precalc and limits) has almost no tabulated reference data. The only "data" are trig values, π, card-deck counts and dates, and I checked these with Python or from knowledge. No web source was opened, so nothing is marked (S). content:check printed the Outlines line with no errors. katex-check found 0 problems in 19598 segments.

## Fixes

- similar-polygons, Q2 (PQRS ~ WXYZ, PQ = 12, WX = 8): hint 1 said "scale factor from the smaller figure's side to the larger's ... WX over PQ". But WX/PQ = 8/12 goes from the larger figure to the smaller one, so the hint contradicted itself. It now reads "Find the scale factor from $PQRS$ to $WXYZ$, using a known pair: $WX$ over $PQ$." The answer 10 is unchanged (C: 8/12 · 15 = 10).
- rotations, text block: the definition said a figure has rotational symmetry if "a rotation of less than 360°" maps it onto itself. A 0° rotation maps every figure onto itself, so the definition was vacuous. It now says "more than $0^\circ$ and less than $360^\circ$" (C).
- slopes-parallel-perpendicular-geometry, Q4 (short): the answer is y = −(3/2)x. The common typed form "y=-3/2x" was rejected. I added it to the accepted list. The existing accepted forms are unchanged (C: slope −3/2 through (2, −3) gives intercept 0).
- complex-polar-form, Q2 (short): "2(cos(π/2)+isin(π/2))" was rejected, although the "pi" version and the "π" version without parentheses were both accepted. I added this form (C).

## Uncertain / for a human

1. equations-of-circles, application callout: "Phone towers' coverage areas and earthquake epicenters are found the same way" overstates things. Epicenters are located by intersecting circles, but tower coverage areas are not. Separately, short Q1 and Q2 accept only the `^` notation (x^2+y^2=36). I left them as they are, because adding "x²" would also accept "x2" after NFKC normalization.
2. matrices-transformations: the summary says the lesson represents "shears" as 2 × 2 matrices, but no block or question covers shears. Either drop the word or add content.
3. proving-triangles-similar, callout: "goes back to Thales measuring the Great Pyramid" is a traditional attribution from ancient anecdote, not documented history. It might be worth softening to "is traditionally credited to".
4. rotations Q5: hint 2 ("Rotate: (0, 3). Translate back.") leaves only adding (1, 1), so it nearly gives the answer.
5. compositions-transformations Q2: the hints ("Rotate: (0, 5)." / "Swap coordinates.") nearly give the answer.
6. sector-area Q5: the hints give both the sector area (6π) and the triangle area (9√3), leaving only the subtraction.
7. dilations Q6: the answer is 2/3 with tolerance 1e-3, so "0.667" and "2/3" are accepted but "0.67" is rejected, even though the prompt says "Enter a fraction or decimal". It's a judgment call whether to widen the tolerance to about 0.004.

Lessons not checked: none.
