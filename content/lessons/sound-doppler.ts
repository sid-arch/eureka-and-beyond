import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "sound-doppler",
  title: "Sound and the Doppler effect",
  summary: "Relate pitch and loudness to frequency and intensity, use the decibel scale, and compute frequency shifts from moving sources and observers.",
  minutes: 30,
  objectives: [
    "Connect pitch to frequency and loudness to intensity.",
    "Use the decibel scale: +10 dB means 10 times the intensity.",
    "Apply the Doppler equation with correct signs.",
  ],
  concepts: [
    { slug: "waves", name: "Waves", description: "Disturbances that carry energy through a medium or through space without carrying matter along.", subject: "subj_phys" },
  ],
  formulas: ["wave-speed"],
  blocks: [
    def("Sound", r`Sound is a longitudinal pressure wave, about 343 m/s in air at 20 °C (faster in liquids and solids). Pitch depends on frequency; humans hear about 20 Hz to 20 kHz. Loudness depends on intensity; each +10 dB multiplies intensity by 10.`),
    def("Doppler effect", r`$f' = f\,\frac{v \pm v_o}{v \mp v_s}$. Use the top signs for motion toward each other (higher pitch) and the bottom signs for moving apart (lower pitch).`),
    example(r`An ambulance siren (700 Hz) moves at 30 m/s`, [
      [r`\text{approaching: } 700\cdot\tfrac{343}{343 - 30} \approx 767\ \text{Hz}`, ""],
      [r`\text{receding: } 700\cdot\tfrac{343}{343 + 30} \approx 644\ \text{Hz}`, "The familiar drop in pitch as it passes."],
    ]),
    callout("application", "Where this shows up", r`Police radar, weather radar and Doppler ultrasound of blood flow all measure speed from frequency shifts; astronomers use the same idea with light (redshift).`),
    activity("doppler-wavefronts", { title: "Drive a siren: see the wavefronts bunch up, then break the sound barrier", params: { mach: 0.5, frequency: 700 } }),
    activity("doppler-wavefronts", {
      title: "Walkthrough: from a parked siren to a sonic boom",
      steps: [
        { title: "Source at rest", body: "A 700 Hz siren standing still sends out evenly spaced circles. Listeners on both sides hear 700 Hz.", params: { mach: 0, frequency: 700 } },
        { title: "The ambulance from the example", body: "At Mach 0.09 (about 31 m/s, close to the example's 30 m/s) the circles crowd together ahead and spread out behind: about 769 Hz approaching and 642 Hz receding.", params: { mach: 0.09, frequency: 700 } },
        { title: "Faster source, bigger shift", body: "At Mach 0.5 the wavelength ahead is halved, so the pitch ahead doubles to 1400 Hz; behind it drops to about 467 Hz.", params: { mach: 0.5, frequency: 700 } },
        { title: "Supersonic: the Mach cone", body: "Above Mach 1 the source outruns its own sound. The wavefronts overlap along a cone, and the pressure jump along it is the sonic boom. At Mach 2 the cone's half-angle is 30°.", params: { mach: 2, frequency: 700 } },
      ],
    }, "watch"),
  ],
  questions: [
    num(2, r`A 500 Hz source approaches a still listener at 20 m/s (v = 343 m/s). What frequency is heard, to the nearest Hz?`, 531, { tolerance: 1, unit: "Hz" }, ["For a source moving toward a still listener, $f' = f\\frac{v}{v - v_s}$.", "Substitute: $500 \\times \\frac{343}{343 - 20}$, then round to the nearest Hz."], r`$500 \cdot \frac{343}{323} \approx 531$.`),
    mc(1, r`A sound goes from 60 dB to 80 dB. Its intensity becomes…`, ["2 times as large", "20 times as large", "100 times as large", "1.33 times as large"], 2, ["Every 10 dB increase multiplies the intensity by 10.", "Going from 60 to 80 dB is two steps of 10 dB, so multiply by $10 \\times 10$."], r`+20 dB: $10 \times 10$.`),
    num(2, r`Lightning is seen, and thunder heard 3 s later. How far away was it, in meters (343 m/s)?`, 1029, { tolerance: 2, unit: "m" }, ["Light arrives almost instantly, so the 3 s delay is the time sound takes to travel.", "Distance is speed times time: $343 \\times 3$."], r`$343 \times 3$ (light's travel time is negligible).`),
    mc(3, r`A listener drives away from a stationary siren. The pitch they hear is…`, ["higher", "lower", "the same", "zero"], 1, ["The Doppler effect: relative motion between source and listener changes the frequency heard.", "Moving away, does the listener meet more or fewer wave crests each second than when standing still?"], r`Moving apart lowers the frequency.`, "review"),
  ],
});
