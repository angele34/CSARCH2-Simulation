<h1 align="center">CSARCH2 Integer Memory Simulation Machine</h1>

<p align="center">
  <a href="[https://integer-machine-simulation.vercel.app]">Live Demo</a> ·
  <a href="[YOUTUBE_LINK]">Video Walkthrough</a> ·
  <a href="#test-cases-and-screenshots">Test Cases</a>
</p>

## Project Overview
 
The **Integer Machine** is a web-based simulator for integer arithmetic and number-system conversion, built for CSARCH2. It shows how a computer represents and manipulates integers at the bit level. It does this by displaying every intermediate step of each operation, not just the final answer.
 
The machine has two parts:
 
1. **Decimal-to-Binary Converter**: converts a decimal integer into its unsigned and signed (two's complement) binary representations for a chosen bit width, with out-of-range error checking.
2. **Arithmetic Unit**: performs **multiplication** using a sequential circuit binary multiplier and **division** using the non-restoring algorithm, showing the register contents at every step.

## Screenshots

| ![ui-1](screenshots/ui/ui-1.png) | ![ui-2](screenshots/ui/ui-2.png) |
|:--:|:--:|
| ![ui-3](screenshots/ui/ui-3.png) | ![ui-4](screenshots/ui/ui-4.png) |
| ![ui-5](screenshots/ui/ui-5.png) | ![ui-6](screenshots/ui/ui-6.png) |
 
## Team Members

<p align="center">
  <a href="https://github.com/angele34"><img src="https://wsrv.nl/?url=github.com/angele34.png&w=130&h=95&fit=contain&mask=circle" width="130" alt="Angel Arwen E. Reyes"/></a>
  &nbsp;&nbsp;
  <a href="https://github.com/andreajadyntan"><img src="https://wsrv.nl/?url=github.com/andreajadyntan.png&w=130&h=95&fit=contain&mask=circle" width="130" alt="Andrea Jadyn K. Tan"/></a>
  &nbsp;&nbsp;
  <a href="https://github.com/anieguo-collab"><img src="https://wsrv.nl/?url=github.com/anieguo-collab.png&w=130&h=95&fit=contain&mask=circle" width="130" alt="Anie H. Guo"/></a>
  &nbsp;&nbsp;
  <a href="https://github.com/La-sinn"><img src="https://wsrv.nl/?url=github.com/La-sinn.png&w=130&h=95&fit=contain&mask=circle" width="130" alt="Mark Canoso"/></a>
  &nbsp;&nbsp;
  <a href="https://github.com/SavageFiend76"><img src="https://wsrv.nl/?url=github.com/SavageFiend76.png&w=130&h=95&fit=contain&mask=circle" width="130" alt="Ulrich Maeko L. Gonzales"/></a>
  <br />
  <a href="https://github.com/angele34"><img src="https://placehold.co/130x32/0d1117/ffffff/png?text=Angel+Reyes&font=roboto" width="130" alt="Angel Arwen E. Reyes"/></a>
  &nbsp;&nbsp;
  <a href="https://github.com/andreajadyntan"><img src="https://placehold.co/130x32/0d1117/ffffff/png?text=Andrea+Tan&font=roboto" width="130" alt="Andrea Jadyn K. Tan"/></a>
  &nbsp;&nbsp;
  <a href="https://github.com/anieguo-collab"><img src="https://placehold.co/130x32/0d1117/ffffff/png?text=Anie+Guo&font=roboto" width="130" alt="Anie H. Guo"/></a>
  &nbsp;&nbsp;
  <a href="https://github.com/La-sinn"><img src="https://placehold.co/130x32/0d1117/ffffff/png?text=Mark+Canoso&font=roboto" width="130" alt="Mark Canoso"/></a>
  &nbsp;&nbsp;
  <a href="https://github.com/SavageFiend76"><img src="https://placehold.co/130x32/0d1117/ffffff/png?text=Ulrich+Gonzales&font=roboto" width="130" alt="Ulrich Maeko L. Gonzales"/></a>
</p>

## Contributing

Check out [CONTRIBUTING.md](CONTRIBUTING.md) for our Git, Issue, branch, commit, testing, and Merge Request workflow.
 
## Features
 
- Decimal to **unsigned** and **signed (two's complement)** binary conversion
- Configurable data size from **2 bits up to 64 bits and beyond**
- **Out-of-bounds detection** with clear error messages
- Operands accepted in **decimal or binary** (decimal is converted to binary internally)
- **Sequential circuit binary multiplier** with step-by-step register trace
- **Non-restoring division** with step-by-step register trace
- Final result shown in binary and decimal
- Input validation (empty input, invalid characters, division by zero, operand too large for the chosen size)
- Responsive landing page with an interactive bit-grid background (respects `prefers-reduced-motion`)

## Specifications
 
### Machine 1: Integer Machine
 
#### 1. Decimal to Binary Conversion
 
| | Details |
|---|---|
| **Input** | A decimal number and a data size (in bits) |
| **Output** | Unsigned binary and signed (two's complement) binary |
| **Error checking** | Reports values that do not fit in the chosen bit width |
 
Valid ranges for an *n*-bit data size:
 
| Representation | Minimum | Maximum |
|---|---|---|
| Unsigned | `0` | `2^n - 1` |
| Signed (two's complement) | `-2^(n-1)` | `2^(n-1) - 1` |
 
For example, with 8 bits: unsigned is `0` to `255`, and signed is `-128` to `127`. A value such as `300` or `-5` (unsigned) produces an out-of-bounds error for that representation.
 
#### 2. Multiplication and Division
 
| | Details |
|---|---|
| **Input** | Two operands in decimal or binary, and a data size (in bits) |
| **Operations** | Multiplication (sequential circuit binary multiplier) and division (non-restoring) |
| **Output** | Step-by-step solution and the final result |
 
## Algorithms
 
### Sequential Circuit Binary Multiplier
 
Uses signed two's complement representation with registers **A** (accumulator, initialized to `0`), **Q** (multiplier), **M** (multiplicand), and a 1-bit auxiliary register **Q₋₁** (initialized to `0`).
 
For each of the *n* bits of the multiplier:
 
1. Inspect the bit pair `Q₀Q₋₁`:
   - If `Q₀Q₋₁ = 01`, perform `A ← A + M`.
   - If `Q₀Q₋₁ = 10`, perform `A ← A − M`.
   - If `Q₀Q₋₁ = 00` or `11`, perform no arithmetic operation.
2. Perform an **Arithmetic Shift Right (ASR)** across `A`, `Q`, and `Q₋₁` (preserving the sign bit of `A`).

After *n* passes, the signed 2*n*-bit product is contained in the register combination `A:Q`.
 
**Sample trace** (`0100 × 0101`, i.e., `4 × 5`, 4 bits):
 
| Pass | Action | A | Q | Q₋₁ |
|------|--------|---|---|-----|
| Init | M = 0100, −M = 1100 | 0000 | 0101 | 0 |
| 1 | Q₀Q₋₁ = 10: A ← A − M, then ASR | 1110 | 0010 | 1 |
| 2 | Q₀Q₋₁ = 01: A ← A + M, then ASR | 0001 | 0001 | 0 |
| 3 | Q₀Q₋₁ = 10: A ← A − M, then ASR | 1110 | 1000 | 1 |
| 4 | Q₀Q₋₁ = 01: A ← A + M, then ASR | 0001 | 0100 | 0 |
 
**Result:** `A:Q = 0001 0100` = **20**
 
### Non-Restoring Division
 
Uses unsigned operands with registers **A** (partial remainder, initialized to `0` with 1 extra sign bit, making it *n* + 1 bits wide), **Q** (dividend, becomes the quotient), and **M** (divisor, *n* + 1 bits wide).
 
For each of the *n* bits of the dividend `Q`:
 
1. Check the sign of `A` (MSB $A_n$) before shifting, then shift `A:Q` left by one bit.
2. If `A` was negative ($A_n = 1$), add `M` (`A ← A + M`); otherwise subtract `M` (`A ← A − M`).
3. Set `Q₀` to the complement of the new MSB of `A` ($\overline{A_n}$: `1` if `A ≥ 0`, `0` if `A < 0`).

After *n* passes, if the final value in `A` is negative ($A_n = 1$), perform one restoration step: `A ← A + M`.
 
**Result:** quotient in `Q`, remainder in `A`.
 
## Tech Stack

| Category | Technology |
|----------|------------|
| **Language** | TypeScript |
| **UI library** | React 19 |
| **Build tool / dev server** | Vite |
| **Package manager** | npm (Node.js 20+) |
| **Deployment** | Vercel |

## Getting Started
 
### Run Locally
 
```bash
git clone https://github.com/angele34/CSARCH2-Simulation.git
cd CSARCH2-Simulation
npm install
npm run dev
```
 
Then open the URL printed in the terminal (usually `http://localhost:5173`).

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Type-check with `tsc`, then create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |

### Deployment

The site is deployed on Vercel. Import the repository and use the **Vite** framework preset (build command `npm run build`, output directory `dist`).
 
### Use the Live Version
 
Open the deployed site: **[\[Integer Machine Simulation\]](https://integer-machine-simulation.vercel.app)**
 
## How to Use
 
1. **Converter:** enter a decimal number, choose a data size, and press **Convert**. The unsigned and signed binary results are shown, or an error if the value is out of range.
2. **Multiplication / Division:** choose the input format (decimal or binary), enter both operands, choose a data size, select the operation, and press **Compute**. The step-by-step table and final result appear below.

## Test Cases and Screenshots
 
All screenshots are stored in [`/screenshots`](./screenshots).
 
### Decimal to Binary
 
| # | Category | Input | Bits | Expected | Screenshot |
|---|----------|-------|------|----------|------------|
| 1 | Normal | `13` | 8 | U: `00001101`, S: `00001101` | `screenshots/conv-01.png` |
| 2 | Normal (negative) | `-13` | 8 | S: `11110011`, unsigned: error | `screenshots/conv-02.png` |
| 3 | Edge (zero) | `0` | 8 | U: `00000000`, S: `00000000` | `screenshots/conv-03.png` |
| 4 | Edge (max unsigned) | `255` | 8 | U: `11111111`, signed: error | `screenshots/conv-04.png` |
| 5 | Edge (min signed) | `-128` | 8 | U: error, S: `10000000` | `screenshots/conv-05.png` |
| 6 | Error (out of range) | `300` | 8 | Out-of-bounds error | `screenshots/conv-06.png` |
| 7 | Edge (smallest size) | `1` | 2 | U: `01`, S: `01` | `screenshots/conv-07.png` |
| 8 | Large size | `1000000000000` | 64 | U: `0000000000000000000000001110100011010100101001010001000000000000`, S: `0000000000000000000000001110100011010100101001010001000000000000` | `screenshots/conv-08.png` |
| 9 | Beyond 64 bits | `-1` | 72 | U: error, S: `111111111111111111111111111111111111111111111111111111111111111111111111` | `screenshots/conv-09.png` |
| 10 | Invalid input | `abc` | 8 | Validation error | `screenshots/conv-10.png` |
 
### Multiplication
 
Operands are signed (two's complement), so the valid range for *n* bits is `-2^(n-1)` to `2^(n-1) - 1`. The product has 2*n* bits.
 
| # | Category | Operand 1 | Operand 2 | Bits | Format | Expected | Screenshot |
|---|----------|-----------|-----------|------|--------|----------|------------|
| 1 | Normal | `7` | `3` | 4 | Decimal | `0001 0101` (21) | `screenshots/mul-01.png` |
| 2 | Binary input | `0111` | `0011` | 4 | Binary | `0001 0101` (21) | `screenshots/mul-02.png` |
| 3 | Negative operand | `-3` | `5` | 4 | Decimal | `1111 0001` (-15) | `screenshots/mul-03.png` |
| 4 | Both negative | `-3` | `-2` | 4 | Decimal | `0000 0110` (6) | `screenshots/mul-04.png` |
| 5 | Multiply by zero | `5` | `0` | 4 | Decimal | `0000 0000` (0) | `screenshots/mul-05.png` |
| 6 | Multiply by one | `5` | `1` | 4 | Decimal | `0000 0101` (5) | `screenshots/mul-06.png` |
| 7 | Max values (min × min) | `-8` | `-8` | 4 | Decimal | `0100 0000` (64) | `screenshots/mul-07.png` |
| 8 | Operand out of range | `8` | `1` | 4 | Decimal | Error: `8` does not fit in 4-bit signed (-8 to 7) | `screenshots/mul-08.png` |
 
### Division
 
Division is **unsigned only**: operands are `0` to `2^n - 1`, so negative values are rejected as out of range. The quotient and the remainder each have *n* bits.
 
| # | Category | Dividend | Divisor | Bits | Format | Expected | Screenshot |
|---|----------|----------|---------|------|--------|----------|------------|
| 1 | Normal | `7` | `2` | 4 | Decimal | Q `0011` (3), R `0001` (1) | `screenshots/div-01.png` |
| 2 | Binary input | `0111` | `0010` | 4 | Binary | Q `0011` (3), R `0001` (1) | `screenshots/div-02.png` |
| 3 | Exact division | `8` | `4` | 4 | Decimal | Q `0010` (2), R `0000` (0) | `screenshots/div-03.png` |
| 4 | Negative dividend | `-7` | `2` | 4 | Decimal | Error: negative values are not allowed (unsigned only) | `screenshots/div-04.png` |
| 5 | Negative divisor | `7` | `-2` | 4 | Decimal | Error: negative values are not allowed (unsigned only) | `screenshots/div-05.png` |
| 6 | Dividend smaller than divisor | `3` | `7` | 4 | Decimal | Q `0000` (0), R `0011` (3) | `screenshots/div-06.png` |
| 7 | Divide by zero | `5` | `0` | 4 | Decimal | Error: division by zero | `screenshots/div-07.png` |
| 8 | Zero dividend | `0` | `5` | 4 | Decimal | Q `0000` (0), R `0000` (0) | `screenshots/div-08.png` |

## Video Walkthrough
 
[![Video Walkthrough](https://img.youtube.com/vi/[VIDEO_ID]/0.jpg)]([YOUTUBE_LINK])
 
**Link:** [YOUTUBE_LINK]
 
The video (5 to 8 minutes) demonstrates the program working correctly and covers normal cases, special cases, edge cases, and different inputs for all features.
 
## Project Structure
 
```
CSARCH2-Simulation/
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx                
│   ├── App.tsx                 # page composition (background, header, sections, footer)
│   ├── styles/                 
│   │   ├── index.css           
│   │   ├── base.css            
│   │   ├── background.css      # ambient canvas and aurora glow
│   │   ├── layout.css          # shared page width
│   │   ├── header.css
│   │   ├── hero.css
│   │   ├── machine-preview.css
│   │   ├── sections.css        # shared section headings
│   │   ├── modules.css         # simulator cards
│   │   ├── process.css         # how-it-works steps
│   │   ├── footer.css
│   │   └── responsive.css      
│   ├── components/                     # React components
│   │   ├── AmbientBits.tsx     # interactive 0/1 grid background (canvas)
│   │   ├── BrandMark.tsx       # logo 
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   ├── MachinePreview.tsx  # hero card
│   │   └── sections/
│   │       ├── Hero.tsx
│   │       ├── Modules.tsx     # converter and multiplier/divider cards
│   │       └── Process.tsx     # configure / execute / understand
│   ├── core/                   # machine logic
│   │   ├── converter/          # decimal > unsigned/signed binary, range checks
│   │   ├── multiplier/         # sequential circuit binary multiplier
│   │   ├── divider/            # non-restoring division
│   │   └── types/              # shared types (e.g., the step-by-step trace format)
│   └── utils/                  # bit helpers, input parsing, validation
├── tests/                      # test cases for the core logic
├── screenshots/                # required test case screenshots
├── index.html
├── vite.config.ts
├── tsconfig.json
├── README.md
├── CONTRIBUTING.md
└── package.json
```
 
## Limitations
 
- Inputs must be integers; fractional and floating-point values are not supported.
- Non-restoring division operates on unsigned integers (`0` to $2^n - 1$); negative operands are rejected as out of range.
- Sequential multiplication uses signed two's complement representation ($-2^{n-1}$ to $2^{n-1} - 1$), and binary inputs must be entered at the exact selected bit width *n*.
- Data sizes are capped at 256 bits in the Arithmetic Unit (and 1,000,000 bits in the Converter) to keep browser rendering responsive.

## References
 
- Uy, R. L. *CSARCH Lecture Series: Sequential Circuit Binary Multiplier (NLec 17)*. College of Computer Studies, De La Salle University – Manila.
- Uy, R. L. *CSARCH Lecture Series: Non-Restoring Division (NLec 19)*. College of Computer Studies, De La Salle University – Manila.