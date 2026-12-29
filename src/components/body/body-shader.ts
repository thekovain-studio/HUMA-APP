import { Skia } from '@shopify/react-native-skia';

/**
 * Lights the body of light, one section at a time. `regions` maps the artwork: red is the whole
 * body, green the muscles, blue a softened body used for the outline and contour lines.
 * Colour is multiplied in, so the white threads stay white and seem to glow.
 */
const effect = Skia.RuntimeEffect.Make(`
uniform shader art;
uniform shader regions;
uniform float2 origin;   // top-left of the artwork on screen
uniform float scale;     // screen points per artwork pixel
uniform float2 fade;     // screen heights between which the feet dissolve into white
uniform float time;
uniform float weave;     // 0 empty, 1 the figure has fully arrived
uniform float focus;     // how far unlit parts step back
uniform float musc;
uniform float nutri;
uniform float hydra;
uniform float bio;
uniform float rest;
uniform float girth;     // 0 as drawn, 1 much heavier, below 0 slimmer
uniform float tall;      // 1 as drawn, less is shorter; the feet stay put
uniform float2 ghost;    // girth of a second outline, the body being aimed for, and its strength
uniform float2 scan;     // screen height of the light passing over the body, and its strength

float hash(float2 p) {
  p = fract(p * float2(0.1031, 0.1137));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1.0, 0.0)), f.x),
             mix(hash(i + float2(0.0, 1.0)), hash(i + float2(1.0, 1.0)), f.x), f.y);
}

float blob(float2 p, float2 at, float2 size) {
  float2 q = (p - at) / size;
  return exp(-dot(q, q));
}

// How much each height of the body widens: most at the belly, little at the head and calves.
float softness(float y) {
  float belly = (y - 510.0) / 150.0;
  float trunk = smoothstep(200.0, 330.0, y) * (1.0 - smoothstep(700.0, 1000.0, y));
  return 0.12 + 0.20 * trunk + 0.56 * exp(-belly * belly);
}

// Half the width of the trunk or legs at each height, in artwork pixels.
float halfWidth(float y) {
  float w = mix(52.0, 125.0, smoothstep(190.0, 290.0, y));
  w = mix(w, 90.0, smoothstep(320.0, 440.0, y));
  w = mix(w, 124.0, smoothstep(470.0, 640.0, y));
  return mix(w, 70.0, smoothstep(760.0, 1050.0, y));
}

// Finds which part of the artwork lands on p once the body is reshaped. The trunk widens and
// carries the arms outward with it, so they never merge.
float2 unshape(float2 p, float girth) {
  p = float2(542.0, 1332.0) + (p - float2(542.0, 1332.0)) / tall;
  float side = sign(p.x - 542.0);
  float away = abs(p.x - 542.0);
  float w = halfWidth(p.y);
  float push = girth * softness(p.y) * w;
  float from = away;
  for (int i = 0; i < 6; i++) {
    float u = from / w;
    from = max(away - push * u / sqrt(sqrt(1.0 + u * u * u * u)), 0.0);
  }
  return float2(542.0 + side * from, p.y);
}

half4 main(float2 screen) {
  float2 p = unshape((screen - origin) / scale, girth);
  half3 base = art.eval(p).rgb;
  half3 region = regions.eval(p).rgb;
  float body = region.r;

  // Clear the faint compression marks out of the near-white background, but not out of the body.
  float paper = smoothstep(0.955, 0.985, min(base.r, min(base.g, base.b)));
  base = mix(base, half3(1.0), paper * (1.0 - body));

  float luma = dot(base, half3(0.299, 0.587, 0.114));
  float thread = smoothstep(0.86, 0.99, luma);

  // MUSC: the muscle groups.
  float across = clamp((p.x - 250.0) / 580.0, 0.0, 1.0);
  half3 muscTint = mix(half3(1.0, 0.50, 0.80), half3(0.62, 0.46, 1.0),
                       smoothstep(0.15, 0.85, across + 0.12 * sin(p.y * 0.012 + time * 0.5)));
  float muscLit = musc * region.g;

  // NUTRI: warmth in the core, gently simmering.
  float simmer = 0.88 + 0.12 * sin(time * 1.7 + noise(p * 0.02) * 6.0);
  float nutriLit = nutri * body * min(1.0, 1.25 * blob(p, float2(542.0, 480.0), float2(105.0, 135.0))) * simmer;
  half3 nutriTint = mix(half3(1.0, 0.87, 0.50), half3(1.0, 0.74, 0.44),
                        blob(p, float2(542.0, 480.0), float2(50.0, 70.0)));

  // HYDRA: water running outward from the core to the hands, head and feet.
  float away = length((p - float2(542.0, 470.0)) * float2(1.0, 0.8));
  float current = sin(away * 0.028 - time * 2.6 + noise(p * 0.018) * 5.0);
  float rivulet = noise(float2(p.x * 0.07, p.y * 0.012 - time * 0.9 * sign(p.y - 470.0)));
  float hydraLit = hydra * body * clamp(0.55 + 0.25 * current + 0.4 * (rivulet - 0.5), 0.0, 1.0);
  hydraLit *= 1.0 - 0.95 * clamp(nutriLit * 1.5, 0.0, 1.0);
  half3 hydraTint = mix(half3(0.42, 0.72, 1.0), half3(0.45, 0.90, 0.98), rivulet);

  // BIO: a fine outline, with contour lines stepping inward like a measured map.
  float fine = pow(4.0 * region.r * (1.0 - region.r), 1.5);
  float halo = pow(4.0 * region.b * (1.0 - region.b), 3.0);
  float level = region.b * 4.0 - time * 0.1;
  float line = smoothstep(0.6, 1.0, abs(2.0 * fract(level) - 1.0));
  float inside = body * smoothstep(0.5, 0.65, region.b) * (1.0 - smoothstep(0.93, 0.99, region.b));
  float bioLit = bio * clamp(fine * 0.95 + halo * 0.28 + line * inside * 0.45, 0.0, 1.0);
  // The hands are too small to trace cleanly.
  bioLit *= 1.0 - 0.8 * smoothstep(205.0, 235.0, abs(p.x - 542.0));
  // A passing scan lights the outline and leaves the whole body glowing at its height.
  float sweep = (screen.y - scan.x) / 26.0;
  bioLit = clamp(bioLit + scan.y * exp(-sweep * sweep) * (0.55 * body + fine), 0.0, 1.0);
  half3 bioTint = half3(0.52, 0.38, 0.95);

  // REST: one slow breath in the chest.
  float breath = 0.5 + 0.5 * sin(time * 1.25);
  float reach = mix(0.85, 1.2, breath);
  float restLit = rest * mix(0.45, 1.0, body) * min(1.0, 1.3 * blob(p, float2(542.0, 330.0), float2(125.0, 120.0) * reach))
                  * mix(0.7, 1.0, breath);
  half3 restTint = mix(half3(0.66, 0.60, 1.0), half3(1.0, 0.60, 0.80),
                       blob(p, float2(542.0, 330.0), float2(55.0, 55.0) * reach));

  float lit = clamp(muscLit + nutriLit + hydraLit + bioLit + restLit, 0.0, 1.0);
  half3 color = mix(base, half3(1.0), 0.28 * focus * (1.0 - lit));

  // A slow shimmer keeps the unlit threads alive.
  half3 iris = half3(0.5) + 0.5 * cos(6.2831 * (noise(p * 0.006 + time * 0.08) + half3(0.0, 0.33, 0.67)));
  color *= mix(half3(1.0), half3(0.92) + 0.08 * iris, 0.5 * body);

  // Where sections overlap their light is averaged, so colours stay clear instead of turning muddy.
  float total = muscLit + nutriLit + hydraLit + bioLit + restLit + 0.0001;
  half3 tint = (muscTint * muscLit + nutriTint * nutriLit + hydraTint * hydraLit + bioTint * bioLit
                + restTint * restLit) / total;
  // Threads hold on to their white, except where the outline or the breath runs through them.
  float hold = 0.95 - 0.75 * thread * (1.0 - 0.85 * clamp((bioLit + 0.7 * restLit) / total, 0.0, 1.0));
  color *= mix(half3(1.0), tint, lit * hold);
  // Gold needs lifting out of the lavender beneath it, or it turns brown.
  color = mix(color, nutriTint, nutriLit * nutriLit / total * 0.6 * (1.0 - 0.7 * thread));
  color = mix(color, half3(1.0), (muscLit + nutriLit + hydraLit) / max(total, 1.0) * thread * 0.35);

  if (ghost.y > 0.001) {
    float edge = regions.eval(unshape((screen - origin) / scale, ghost.x)).r;
    color = mix(color, half3(0.51, 0.35, 0.93), pow(4.0 * edge * (1.0 - edge), 2.0) * 0.8 * ghost.y);
  }

  // Arriving: threads weave in from the top first, and the body fills in behind them.
  float ragged = 170.0 * noise(float2(p.x * 0.035, 3.0)) + 60.0 * noise(p * 0.03);
  float woven = 1.0 - smoothstep(-160.0, 0.0, p.y + ragged - mix(20.0, 1750.0, weave));
  color = mix(half3(1.0), color, woven);

  color = mix(color, half3(1.0), smoothstep(fade.x, fade.y, screen.y));
  return half4(color, 1.0);
}
`);

if (!effect) {
  throw new Error('The body shader failed to compile');
}

export const bodyShader = effect;
