// Activity definitions added by group p4 (see shared/activities.ts for the shape).
import type { ActivityDef } from "../activities.ts";

const n = (key: string, label: string, def: number, min: number, max: number, step: number) => ({ key, label, type: "number" as const, default: def, min, max, step });
const sel = (key: string, label: string, def: string, options: string[]) => ({ key, label, type: "select" as const, default: def, options });
const bool = (key: string, label: string, def: boolean) => ({ key, label, type: "boolean" as const, default: def });

export const DEFS_P4: ActivityDef[] = [
  {
    id: "charging-electroscope", title: "Charging an electroscope", subject: "physics",
    summary: "Rub a rod, bring it near, touch it to the knob and ground an electroscope: charging by friction, conduction and induction with charge conserved.",
    params: [sel("rod", "Rod and cloth", "rubber", ["rubber", "glass"]), n("rubs", "Rubs already done", 0, 0, 4, 1), sel("position", "Rod position", "far", ["far", "near", "touch"]), bool("grounded", "Grounded", false), n("scope", "Electroscope starting charge", 0, -8, 8, 1)],
  },
  {
    id: "charge-sharing", title: "Charge sharing between conductors", subject: "physics",
    summary: "Join two charged spheres with a wire and watch charge flow until their potentials match; compare surface densities and fields.",
    params: [n("r1", "Radius 1 (cm)", 10, 2, 30, 1), n("r2", "Radius 2 (cm)", 30, 2, 30, 1), n("q1", "Charge 1 (nC)", 10, -10, 10, 0.5), n("q2", "Charge 2 (nC)", 0, -10, 10, 0.5), bool("connected", "Start connected", false)],
  },
  {
    id: "charge-assembly", title: "Potential energy of point charges", subject: "physics",
    summary: "Drag two or three point charges and read each pair's energy kq₁q₂/r, the total work to assemble them, and U(r) or F(r) for a pair.",
    params: [sel("count", "Charges", "3", ["2", "3"]), sel("graph", "Graph", "U", ["U", "F"]), n("q1", "q₁ (μC)", 2, -5, 5, 0.5), n("q2", "q₂ (μC)", 3, -5, 5, 0.5), n("q3", "q₃ (μC)", -2, -5, 5, 0.5), n("x1", "x₁ (m)", -0.15, -0.3, 0.3, 0.025), n("y1", "y₁ (m)", -0.1, -0.25, 0.25, 0.025), n("x2", "x₂ (m)", 0.15, -0.3, 0.3, 0.025), n("y2", "y₂ (m)", -0.1, -0.25, 0.25, 0.025), n("x3", "x₃ (m)", 0, -0.3, 0.3, 0.025), n("y3", "y₃ (m)", 0.15, -0.25, 0.25, 0.025)],
  },
  {
    id: "charge-accelerator", title: "Accelerating charges through a voltage", subject: "physics",
    summary: "Release an electron, proton or alpha particle between charged plates and watch K + qV stay constant as it speeds up.",
    params: [sel("particle", "Particle", "proton", ["electron", "proton", "alpha"]), n("voltage", "Voltage (V)", 2000, 0, 5000, 100), n("gap", "Plate gap (cm)", 2, 0.5, 5, 0.5)],
  },
  {
    id: "closest-approach", title: "Closest approach and escape", subject: "physics",
    summary: "Fire an alpha particle at a nucleus or a charged bead at a fixed charge; an energy diagram shows the turning point, closest approach and escape.",
    params: [sel("system", "System", "nucleus", ["nucleus", "beads"]), n("energy", "Alpha energy (MeV)", 5, 1, 10, 0.5), n("Z", "Nucleus Z", 79, 1, 92, 1), n("Q", "Fixed charge (μC)", 2, -5, 5, 0.5), n("q", "Bead charge (μC)", 1, -5, 5, 0.5), n("v0", "Launch speed (m/s)", 6, 0, 20, 0.5)],
  },
  {
    id: "capacitor-lab", title: "Parallel-plate capacitor", subject: "physics",
    summary: "Change plate area, gap and dielectric with the battery connected or removed; see charges, field lines, C, Q, V, E and stored energy.",
    params: [n("area", "Plate area (cm²)", 100, 25, 400, 5), n("gap", "Gap (mm)", 2, 0.5, 8, 0.1), n("kappa", "Dielectric constant", 1, 1, 10, 0.1), n("fill", "Slab fills (fraction)", 1, 0, 1, 0.05), n("voltage", "Battery voltage (V)", 6, 0, 12, 0.5), bool("battery", "Battery connected", true)],
  },
  {
    id: "capacitor-geometry", title: "Capacitance from the field", subject: "physics",
    summary: "For parallel-plate, spherical and cylindrical capacitors, integrate E(r) from Gauss's law to get ΔV, then C = Q/ΔV and the stored energy.",
    params: [sel("geometry", "Geometry", "spherical", ["parallel", "spherical", "cylindrical"]), n("a", "Inner radius a (cm)", 4, 1, 10, 0.5), n("b", "Outer radius b (cm)", 12, 2, 20, 0.5), n("charge", "Charge (nC)", 5, 1, 20, 0.5), n("probe", "Integrate to r (cm)", 8, 1, 20, 0.1)],
  },
  {
    id: "kirchhoff-circuit", title: "Kirchhoff's loop and junction rules", subject: "physics",
    summary: "Solve one- and two-loop circuits with two batteries: live branch currents, junction check and a potential map around any loop.",
    params: [sel("mode", "Circuit", "two", ["single", "two"]), n("emf1", "ε₁ (V)", 10, 0, 24, 1), n("emf2", "ε₂ (V)", 4, 0, 24, 1), n("r1", "R₁ (Ω)", 2, 1, 20, 1), n("r2", "R₂ (Ω)", 2, 1, 20, 1), n("r3", "R₃ (Ω)", 4, 1, 20, 1), bool("flip1", "Flip ε₁", false), bool("flip2", "Flip ε₂", false), sel("loop", "Loop to walk", "left", ["left", "right", "outer"])],
  },
  {
    id: "household-power", title: "Household power and cost", subject: "physics",
    summary: "Pick a household device, set hours and price, and see its current, resistance, kilowatt-hours and monthly cost compared with other devices.",
    params: [sel("device", "Device", "bulb", ["led", "bulb", "laptop", "tv", "fridge", "microwave", "dryer", "heater"]), n("hours", "Hours per day", 5, 0, 24, 0.1), n("price", "Price (¢/kWh)", 15, 5, 40, 1), sel("voltage", "Supply voltage", "120", ["120", "230"])],
  },
  {
    id: "drift-wire", title: "Current, drift and resistance in a wire", subject: "physics",
    summary: "See electrons drift through a metal wire; read current density, drift speed, resistivity with temperature, and the resistance of uniform or tapered wires.",
    params: [sel("focus", "Focus", "current", ["current", "resistance"]), sel("metal", "Metal", "copper", ["copper", "aluminum", "silver", "gold"]), n("current", "Current (A)", 10, 0, 20, 0.5), n("diameter", "Diameter (mm)", 1.13, 0.5, 4, 0.01), n("diameter2", "Right-end diameter (mm)", 1.13, 0.5, 4, 0.01), n("length", "Length (m)", 10, 0.1, 50, 0.1), n("temperature", "Temperature (°C)", 20, -50, 300, 5)],
  },
  {
    id: "wire-field-force", title: "Magnetic fields and forces", subject: "physics",
    summary: "Probe the circular field around a current-carrying wire, then find the force on a moving charge or a wire in a field with the right-hand rule.",
    params: [sel("mode", "Show", "field", ["field", "force"]), n("current", "Wire current (A)", 10, -20, 20, 1), n("distance", "Distance (cm)", 2, 1, 10, 0.5), sel("object", "Object", "charge", ["charge", "wire"]), n("charge", "Charge (μC)", 2, -5, 5, 0.5), n("speed", "Speed (m/s)", 500, 0, 1000, 10), n("angle", "Angle to B (°)", 90, 0, 180, 5), n("field", "Field (T)", 0.4, 0, 2, 0.05), n("wireCurrent", "Current in field (A)", 3, 0, 10, 0.5), n("length", "Wire length (m)", 0.2, 0.05, 1, 0.05)],
  },
  {
    id: "dipole-torque", title: "Magnetic dipoles", subject: "physics",
    summary: "Release a current loop in a field and watch the torque μB sin θ align it; cut a bar magnet and see every piece keep two poles.",
    params: [sel("mode", "Dipole", "loop", ["loop", "magnet"]), n("turns", "Turns", 50, 1, 100, 1), n("current", "Current (A)", 2, 0, 5, 0.1), n("side", "Side (cm)", 10, 2, 20, 1), n("field", "Field (T)", 0.2, 0, 1, 0.05), n("angle", "Angle (°)", 90, 0, 180, 1), n("pieces", "Pieces", 1, 1, 4, 1)],
  },
  {
    id: "solenoid-core", title: "Solenoids and permeability", subject: "physics",
    summary: "Put air, aluminum, copper, water, bismuth or iron inside a solenoid and compare B = μᵣμ₀nI; see how ferro-, para- and diamagnets respond.",
    params: [sel("core", "Core", "air", ["air", "aluminum", "copper", "water", "bismuth", "iron"]), n("turns", "Turns per metre", 1000, 100, 5000, 100), n("current", "Current (A)", 2, 0, 5, 0.1), n("ironMur", "Iron μr", 200, 50, 5000, 50)],
  },
  {
    id: "biot-savart", title: "Biot–Savart law", subject: "physics",
    summary: "Add up current elements to find B at the centre of an arc or loop, and near a finite straight wire compared with an infinite one.",
    params: [sel("mode", "Shape", "arc", ["arc", "segment"]), n("current", "Current (A)", 5, 0.5, 20, 0.5), n("radius", "Radius (cm)", 5, 1, 20, 0.5), n("angle", "Arc angle (°)", 360, 10, 360, 5), n("length", "Segment length (cm)", 20, 2, 100, 1), n("distance", "Distance (cm)", 5, 1, 20, 0.5), n("offset", "Offset (cm)", 0, -50, 50, 1), n("elements", "Elements", 8, 2, 60, 1)],
  },
  {
    id: "ampere-loop", title: "Ampère's law", subject: "physics",
    summary: "Move an Amperian loop through a thick wire, a solenoid or a toroid and compare enclosed current, ∮B·dℓ and B.",
    params: [sel("mode", "Distribution", "wire", ["wire", "solenoid", "toroid"]), n("current", "Current (A)", 10, 0, 20, 0.5), n("radius", "Wire radius (mm)", 4, 1, 10, 0.5), n("loop", "Loop radius (mm)", 2, 0, 30, 0.1), n("turnsPerMetre", "Turns per metre", 1000, 100, 5000, 100), n("height", "Loop top (× radius)", 1.5, 0, 3, 0.05), n("turns", "Toroid turns", 500, 10, 2000, 10), n("inner", "Toroid inner radius (cm)", 10, 5, 15, 0.5), n("outer", "Toroid outer radius (cm)", 15, 8, 25, 0.5), n("toroidLoop", "Toroid loop radius (cm)", 12, 0, 30, 0.5)],
  },
  {
    id: "flux-tilt", title: "Flux through a tilted surface", subject: "physics",
    summary: "Tilt a flat surface or loop in a uniform electric or magnetic field and see the flux follow FA cos θ.",
    params: [sel("kind", "Field", "magnetic", ["electric", "magnetic"]), n("field", "Field strength", 0.4, 0.05, 1000, 0.05), n("area", "Area (m²)", 0.05, 0.01, 0.1, 0.005), n("angle", "Angle (°)", 60, 0, 360, 5)],
  },
  {
    id: "gauss-count", title: "Flux through a closed surface", subject: "physics",
    summary: "Move charges inside and outside a closed surface and count field lines leaving and entering: the net flux depends only on the enclosed charge.",
    params: [n("q1", "q₁ (μC)", 2, -3, 3, 0.5), n("x1", "q₁ x", 150, 30, 290, 5), n("y1", "q₁ y", 135, 30, 240, 5), n("q2", "q₂ (μC)", 0, -3, 3, 0.5), n("x2", "q₂ x", 260, 30, 290, 5), n("y2", "q₂ y", 70, 30, 240, 5), n("radius", "Surface radius", 70, 30, 110, 5)],
  },
  {
    id: "wire-loop-flux", title: "Flux of a non-uniform field", subject: "physics",
    summary: "Slice a rectangle beside a long wire into strips and add B h dx to find the flux, compared with the exact logarithm.",
    params: [n("current", "Current (A)", 10, 1, 50, 1), n("near", "Near edge (m)", 0.05, 0.01, 0.2, 0.01), n("width", "Width (m)", 0.1, 0.02, 0.2, 0.01), n("height", "Height (m)", 0.2, 0.05, 0.3, 0.01), n("strips", "Strips", 5, 1, 40, 1)],
  },
  {
    id: "rail-rod", title: "Sliding rod on rails", subject: "physics",
    summary: "Move a rod on rails through a magnetic field at constant speed, coasting or pulled; read emf BLv, induced current, magnetic drag and v(t).",
    params: [sel("mode", "Motion", "coast", ["steady", "coast", "pull"]), n("field", "Field (T)", 0.8, 0.1, 1.5, 0.05), n("length", "Rod length (m)", 0.5, 0.1, 1, 0.05), n("resistance", "Resistance (Ω)", 2, 0.5, 10, 0.5), n("mass", "Mass (kg)", 0.1, 0.05, 1, 0.05), n("v0", "Starting speed (m/s)", 4, 0, 6, 0.5), n("force", "Applied force (N)", 0.2, 0, 1, 0.05)],
  },
];
