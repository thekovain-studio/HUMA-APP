import {
  BlurMask,
  Canvas,
  Circle,
  Fill,
  FilterMode,
  Group,
  ImageShader,
  Line,
  LinearGradient,
  MipmapMode,
  Path,
  rect,
  Shader,
  Skia,
  useImage,
  vec,
} from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { bodyShader } from '@/components/body/body-shader';
import { ramp } from '@/components/body/story';

import { HEALTHY_FROM, HEALTHY_TO } from './profile';
import type { QuestionsSceneProps } from './scene-props';
import { SCALE_LEFT, SCALE_RIGHT, SCALE_Y, scaleAt, VIOLET } from './theme';

const SCALE_COLORS = ['#5AA9F5', '#8C7BF0', '#EE7FC0', '#F2A93B'];

/** The same figure, in the same place, that the body of light story ends on. */
export function QuestionsScene({
  time,
  crop,
  lights,
  pulse,
  girth,
  tall,
  ghostGirth,
  ghost,
  beat,
  measure,
  land,
  reach,
  bmi,
  adult,
  onReady,
}: QuestionsSceneProps) {
  const { width, height } = useSafeAreaFrame();
  const k = Math.min(width / 360, height / 800);
  const art = useImage(require('@/assets/images/body-of-light.png'));
  const regions = useImage(require('@/assets/images/body-regions.png'));

  const ready = !!art && !!regions;
  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);

  const scale = 0.465 * k;
  const originX = width / 2 - 542 * scale;
  const originY = height * 0.16 - 62 * scale;
  const uniforms = useDerivedValue(() => {
    const lit = lights.get();
    const c = crop.get();
    const m = measure.get();
    return {
      origin: vec(originX, originY),
      scale,
      fade: vec(height * (0.68 - 0.24 * c), height * (0.79 - 0.23 * c)),
      time: time.get(),
      weave: 1,
      focus: c,
      musc: Math.min(lit.musc + 0.7 * beat.get(), 1),
      nutri: lit.nutri,
      hydra: lit.hydra,
      bio: Math.min(lit.bio + 0.6 * pulse.get(), 1),
      rest: lit.rest,
      girth: girth.get(),
      tall: tall.get(),
      ghost: vec(ghostGirth.get(), ghost.get()),
      scan: vec(height * ringAt(m), ramp(m, 0.05, 0.15) * (1 - ramp(m, 0.6, 0.7))),
    };
  });

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {ready && (
        <>
          <Fill>
            <Shader source={bodyShader} uniforms={uniforms}>
              {[art, regions].map((image, i) => (
                <ImageShader
                  key={i}
                  image={image}
                  fit="none"
                  tx="clamp"
                  ty="clamp"
                  sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.None }}
                />
              ))}
            </Shader>
          </Fill>
          {bmi !== null && (
            <Measure
              width={width}
              height={height}
              k={k}
              bmi={bmi}
              adult={adult}
              measure={measure}
              land={land}
              reach={reach}
            />
          )}
        </>
      )}
    </Canvas>
  );
}

type MeasureProps = Pick<QuestionsSceneProps, 'measure' | 'land' | 'reach' | 'adult'> & {
  width: number;
  height: number;
  k: number;
  bmi: number;
};

/** Screen height of the ring, as a share: up from the feet to the crown, then down to the scale. */
function ringAt(progress: number) {
  'worklet';
  const feet = 0.9;
  const crown = 0.17;
  const up = feet + (crown - feet) * ramp(progress, 0.08, 0.62);
  return up + (SCALE_Y - crown) * ramp(progress, 0.62, 0.86);
}

function Measure({ width, height, k, bmi, adult, measure, land, reach }: MeasureProps) {
  const middle = width / 2;
  const y = height * SCALE_Y;
  const left = width * SCALE_LEFT;
  const right = width * SCALE_RIGHT;
  const target = width * scaleAt(bmi);
  const from = width * scaleAt(HEALTHY_FROM);
  const to = width * scaleAt(HEALTHY_TO);

  /** One half of the ring. As it lands it flattens and widens until it is the scale. */
  const half = (t: number, front: boolean) => {
    'worklet';
    const open = ramp(t, 0.8, 1);
    const rx = 118 * k + (right - middle - 118 * k) * open;
    const ry = 15 * k * (1 - open) + 0.01;
    const box = rect(middle - rx, height * ringAt(t) - ry, rx * 2, ry * 2);
    return Skia.PathBuilder.Make().addArc(box, front ? 0 : 180, 180).build();
  };
  const front = useDerivedValue(() => half(measure.get(), true));
  const back = useDerivedValue(() => half(measure.get(), false));
  const ringOpacity = useDerivedValue(
    () => ramp(measure.get(), 0.02, 0.1) * (1 - ramp(measure.get(), 0.92, 1))
  );
  const scaleOpacity = useDerivedValue(() => 0.9 * ramp(measure.get(), 0.9, 1));

  const dotX = useDerivedValue(() => left + (target - left) * land.get());
  const dotOpacity = useDerivedValue(() => ramp(land.get(), 0, 0.08));
  const halo = useDerivedValue(() => (10 + 5 * Math.sin(Math.PI * land.get())) * k);

  const healthy = bmi >= HEALTHY_FROM && bmi <= HEALTHY_TO;
  const edge = target < from ? from : to;
  const link = Skia.Path.MakeFromSVGString(
    `M${target} ${y} Q${(target + edge) / 2} ${y - 30 * k} ${edge} ${y}`
  )!;

  return (
    <>
      <Group opacity={ringOpacity} style="stroke" strokeCap="round">
        <Path path={back} color={VIOLET} strokeWidth={2 * k} opacity={0.3} />
        <Path path={front} color={VIOLET} strokeWidth={9 * k} opacity={0.5}>
          <BlurMask blur={8 * k} style="normal" />
        </Path>
        <Path path={front} color={VIOLET} strokeWidth={4 * k} />
        <Path path={front} color="white" strokeWidth={1.6 * k} />
      </Group>
      <Line p1={vec(left, y)} p2={vec(right, y)} strokeWidth={2 * k} strokeCap="round" opacity={scaleOpacity}>
        <LinearGradient start={vec(left, y)} end={vec(right, y)} colors={SCALE_COLORS} />
      </Line>
      {adult && (
        <Group opacity={reach}>
          <Line p1={vec(from, y)} p2={vec(to, y)} strokeWidth={9 * k} strokeCap="round" color={VIOLET} opacity={0.4}>
            <BlurMask blur={6 * k} style="normal" />
          </Line>
          <Line p1={vec(from, y)} p2={vec(to, y)} strokeWidth={5 * k} strokeCap="round" color={VIOLET} />
          {!healthy && (
            <Path path={link} style="stroke" strokeWidth={1.4 * k} strokeCap="round" color={VIOLET} end={reach} />
          )}
        </Group>
      )}
      <Group opacity={dotOpacity}>
        <Circle cx={dotX} cy={y} r={halo} color="#E248B2" opacity={0.25} />
        <Circle cx={dotX} cy={y} r={7 * k} color="white" />
        <Circle cx={dotX} cy={y} r={4.5 * k} color="#E248B2" />
      </Group>
    </>
  );
}
