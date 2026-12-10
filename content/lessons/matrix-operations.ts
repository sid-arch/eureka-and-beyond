import { activity, callout, def, example, lesson, mc, num, text } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "matrix-operations",
  title: "Matrix operations",
  summary: "Add, subtract and scale matrices, multiply matrices row-by-column, and recognize when products are defined and that order matters.",
  minutes: 30,
  objectives: [
    "Identify a matrix's dimensions and entries.",
    "Add, subtract and multiply matrices by a scalar.",
    "Multiply matrices, check whether a product is defined, and show AB ≠ BA in general.",
  ],
  concepts: [
    { slug: "matrices", name: "Matrices", description: "Rectangular arrays of numbers with their own arithmetic.", subject: "subj_math" },
  ],
  blocks: [
    def("Matrix", r`A rectangular array of numbers with $m$ rows and $n$ columns (an $m \times n$ matrix). The entry in row $i$, column $j$ is $a_{ij}$.`),
    text(r`Add or subtract matrices of the same dimensions entry by entry. Multiplying by a scalar multiplies every entry. Matrix multiplication is different: the entry in row $i$, column $j$ of $AB$ is the dot product of row $i$ of $A$ with column $j$ of $B$. It's defined only when $A$'s columns equal $B$'s rows: $(m \times n)(n \times p) = m \times p$.`),
    example(r`Multiply $\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}\begin{bmatrix} 5 & 0 \\ -1 & 2 \end{bmatrix}$`, [
      [r`\begin{bmatrix} 1\cdot5 + 2\cdot(-1) & 1\cdot0 + 2\cdot2 \\ 3\cdot5 + 4\cdot(-1) & 3\cdot0 + 4\cdot2 \end{bmatrix}`, "Row times column."],
      [r`\begin{bmatrix} 3 & 4 \\ 11 & 8 \end{bmatrix}`, ""],
    ], r`In the other order: $\begin{bmatrix} 5 & 0 \\ -1 & 2 \end{bmatrix}\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix} = \begin{bmatrix} 5 & 10 \\ 5 & 6 \end{bmatrix}$: a different result.`),
    callout("warning", "Not commutative", r`$AB$ and $BA$ are usually different, and one may be defined while the other isn't.`),
    callout("application", "Where this shows up", r`Graphics engines rotate and scale images with matrix multiplication, spreadsheets of prices times quantities are matrix products, and neural networks are built from matrix multiplications.`),
    activity("matrix-lab", {"title": "Matrix arithmetic and row-by-column products", "params": {"mode": "arith", "op": "AB"}, "steps": [{"title": "Add entry by entry", "body": "A + B adds matching positions.", "params": {"mode": "arith", "op": "add"}}, {"title": "Scalar multiple", "body": "2A doubles every entry.", "params": {"mode": "arith", "op": "scale", "k": 2}}, {"title": "Row times column", "body": "Each entry of AB is a row of A dotted with a column of B.", "params": {"mode": "arith", "op": "AB"}}, {"title": "AB ≠ BA", "body": "Swap the order: BA is a different matrix here.", "params": {"mode": "arith", "op": "BA"}}]}),
  ],
  questions: [
    mc(1, r`A matrix has 3 rows and 4 columns. Its dimensions are…`, ["4 × 3", "3 × 4", "7", "12 × 1"], 1, ["Matrix dimensions are always written as rows × columns, in that order."], r`Rows × columns: 3 × 4.`),
    num(2, r`$A$ is 2 × 3 and $B$ is 3 × 5. How many entries does $AB$ have?`, 10, {}, ["For $AB$, an $m \\times n$ times an $n \\times p$ gives an $m \\times p$ matrix.", "Here $AB$ is 2 × 5. How many entries does a 2 × 5 matrix have?"], r`$AB$ is 2 × 5: 10 entries.`),
    mc(2, r`$A$ is 2 × 3 and $B$ is 2 × 3. Which is defined?`, ["AB", "A + B", "BA", "All of these"], 1, ["Addition needs equal dimensions; a product needs inner dimensions that match.", "For AB, compare A's columns (3) with B's rows (2). For BA, compare B's columns with A's rows."], r`Same dimensions allow addition; neither product is defined.`),
    num(3, r`Find the entry in row 2, column 1 of $\begin{bmatrix} 2 & -1 \\ 0 & 3 \end{bmatrix}\begin{bmatrix} 4 & 1 \\ 5 & -2 \end{bmatrix}$.`, 15, {}, ["Entry (i, j) of a product is row i of the first matrix times column j of the second.", "Row 2 is (0, 3) and column 1 is (4, 5). Multiply matching entries and add."], r`$0 \cdot 4 + 3 \cdot 5 = 15$.`, "review"),
  ],
});
