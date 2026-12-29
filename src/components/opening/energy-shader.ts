import { Skia } from '@shopify/react-native-skia';

/**
 * Brings the still artwork to life. Everything is in artwork space (0..1 on both axes).
 *
 * The river widens exponentially below the door, so a point's streamline is known exactly:
 * moving up by `s` pulls x toward the centre by exp(-SPREAD * s). Sampling the artwork further
 * up its own streamline makes the light travel down and outward without bending the edges.
 */
const effect = Skia.RuntimeEffect.Make(`
uniform shader art;
uniform float2 artSize;
uniform float2 origin;   // top-left of the artwork on screen
uniform float scale;     // screen points per artwork pixel
uniform float time;
uniform float pour;
uniform float glow;
uniform float surge;
uniform float2 touch;    // screen points
uniform float pull;      // 0 when nobody is touching, 1 at full attraction
uniform float launch;    // seconds since the door took off, 0 before
uniform float rise;      // how far the artwork has climbed, in artwork heights
uniform float rush;      // distance the streaks have travelled

const float CENTER = 0.5;
const float DOOR = 0.5;
const float SPREAD = 8.3;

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

/** The energy at full speed: the artwork's colours drawn out into falling streaks. */
half3 streaks(float2 p) {
  float speed = smoothstep(0.6, 2.4, launch);
  // Lanes fan out slightly from above, where the door went.
  float lane = (p.x - CENTER) / (0.75 + 0.45 * p.y);
  float stretch = mix(2.6, 0.7, speed);
  float bend = 0.05 * (1.0 - speed) * sin(p.y * 5.0 + lane * 4.0);
  float x = lane + bend + 7.0;

  float broad = noise(float2(x * 5.0, p.y * stretch * 0.6 - rush * 0.5));
  float tint = noise(float2(x * 7.0 + 40.0, p.y * stretch * 0.5 - rush * 0.6));
  float fine = noise(float2(x * 34.0, p.y * stretch - rush));
  float hair = noise(float2(x * 110.0, p.y * stretch * 0.8 - rush * 1.5));

  half3 pink = half3(0.97, 0.76, 0.96);
  half3 blue = half3(0.72, 0.80, 1.0);
  half3 violet = half3(0.83, 0.76, 0.98);
  half3 gold = half3(1.0, 0.91, 0.76);
  half3 c = mix(blue, violet, smoothstep(0.2, 0.5, tint));
  c = mix(c, pink, smoothstep(0.42, 0.68, tint));
  c = mix(c, gold, smoothstep(0.62, 0.85, broad) * 0.8);
  float light = smoothstep(0.5, 0.95, fine) * 0.65 + smoothstep(0.62, 0.95, hair) * (0.25 + 0.55 * speed);
  light += 0.45 * exp(-lane * lane * 14.0);
  return mix(c, half3(1.0), clamp(light, 0.0, 1.0));
}

half3 sampleUp(float2 uv, float s) {
  float2 p = float2(CENTER + (uv.x - CENTER) * exp(-SPREAD * s), uv.y - s);
  return art.eval(clamp(p, float2(0.001), float2(0.999)) * artSize).rgb;
}

half4 main(float2 screen) {
  float2 place = (screen - origin) / (scale * artSize);
  float2 uv = float2(place.x, place.y + rise);

  // The stream opens up behind the door as it climbs.
  float wide = 1.0 + 1.8 * smoothstep(0.5, 1.6, launch) * smoothstep(DOOR, DOOR + 0.2, uv.y);
  uv.x = CENTER + (uv.x - CENTER) / wide;

  // A finger draws the stream a little way toward it, strongest at its own height.
  float2 finger = (touch - origin) / (scale * artSize);
  float below = smoothstep(DOOR, DOOR + 0.12, uv.y);
  float gap = (uv.y - finger.y) / 0.17;
  float lean = pull * below * exp(-gap * gap);
  uv.x -= clamp(finger.x - CENTER, -0.3, 0.3) * 0.3 * lean;
  half3 still = art.eval(clamp(uv, float2(0.001), float2(0.999)) * artSize).rgb;

  float dx = abs(uv.x - CENTER);
  float width = 0.045 * exp(SPREAD * (uv.y - 0.6));
  float river = (1.0 - smoothstep(0.85, 1.25, dx / width)) * smoothstep(DOOR, DOOR + 0.05, uv.y);

  // Two copies half a cycle apart, cross-faded, so the flow never visibly restarts.
  float reach = 0.11 * smoothstep(DOOR, DOOR + 0.28, uv.y);
  float a = fract(time * 0.42);
  float b = fract(a + 0.5);
  half3 flowing = mix(sampleUp(uv, reach * a), sampleUp(uv, reach * b), abs(2.0 * a - 1.0));

  // Pulses of light running down the stream, bent so they lead in the middle.
  float lane = (uv.x - CENTER) / width;
  float travel = uv.y * 13.0 + lane * lane * 1.1 - time * 3.4;
  float pulse = pow(0.5 + 0.5 * sin(travel + 0.8 * sin(lane * 3.0 + time * 0.6)), 5.0);

  float luma = dot(flowing, half3(0.299, 0.587, 0.114));
  half3 vivid = mix(half3(luma), flowing, 1.45 + 0.5 * surge);
  vivid += (pulse * 0.13 + surge * 0.05) * (1.0 - 0.5 * abs(lane));
  float2 near = (screen - touch) / 110.0;
  vivid += 0.12 * pull * exp(-dot(near, near));
  half3 color = mix(still, clamp(vivid, 0.0, 1.0), river);

  // The front of the pour: nothing below it has arrived yet.
  float front = mix(DOOR - 0.02, 1.45, pour);
  float arrived = 1.0 - smoothstep(front - 0.22, front, uv.y + dx * 0.35);
  float visible = glow * mix(1.0, arrived, smoothstep(DOOR - 0.03, DOOR + 0.02, uv.y));

  half3 picture = mix(half3(1.0), color, visible);

  // The artwork ends just below the stream, so the streaks take over from there and then everywhere.
  float under = smoothstep(0.7, 0.97, uv.y) * smoothstep(0.0, 0.5, launch);
  float full = smoothstep(1.1, 1.8, launch) * smoothstep(DOOR - 0.02, DOOR + 0.12, uv.y);
  float fast = max(under, full);
  if (fast > 0.0) picture = mix(picture, streaks(place), fast);

  // Speed turns to soft white light, and the next screen comes out of it.
  picture = mix(picture, half3(1.0), smoothstep(2.1, 2.65, launch));
  float alpha = 1.0 - smoothstep(2.6, 3.0, launch);
  return half4(picture * alpha, alpha);
}
`);

if (!effect) {
  throw new Error('The opening energy shader failed to compile');
}

export const energyShader = effect;
