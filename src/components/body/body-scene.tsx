import {
  BlurMask,
  Canvas,
  Circle,
  Fill,
  FilterMode,
  Group,
  ImageShader,
  interpolateColors,
  LinearGradient,
  MipmapMode,
  Path,
  Shader,
  Skia,
  Text,
  useFont,
  useImage,
  vec,
  type SkFont,
  type SkPath,
} from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { bodyShader } from './body-shader';
import type { BodySceneProps } from './scene-props';
import { END, END_LINE, END_NAME, ramp, sectionLight, SECTIONS, wordsLight } from './story';
import { ARRIVING, JOURNEYS } from './thread-paths';

const INK = '#2B2A35';
const LEFT = 24;

const toPath = (d: string) => Skia.Path.MakeFromSVGString(d)!;
const arriving = ARRIVING.map(toPath);
const journeys = JOURNEYS.map((journey) => ({ ...journey, paths: journey.paths.map(toPath) }));

export function BodyScene({ time, weave, position, onReady }: BodySceneProps) {
  const { width, height } = useSafeAreaFrame();
  // The layout was drawn at 360 x 800 and scales to fit.
  const k = Math.min(width / 360, height / 800);
  const art = useImage(require('@/assets/images/body-of-light.png'));
  const regions = useImage(require('@/assets/images/body-regions.png'));
  const thin = useFont(require('@expo-google-fonts/outfit/100Thin/Outfit_100Thin.ttf'), 50 * k);
  const light = useFont(
    require('@expo-google-fonts/outfit/200ExtraLight/Outfit_200ExtraLight.ttf'),
    25 * k
  );
  const label = useFont(require('@expo-google-fonts/outfit/300Light/Outfit_300Light.ttf'), 16 * k);

  const ready = !!art && !!regions && !!thin && !!light && !!label;
  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);

  const scale = 0.465 * k;
  const originY = height * 0.16 - 62 * scale;
  // The figure's middle is at 542 in the artwork; keep it on the centre line throughout.
  const originX = width / 2 - 542 * scale;
  const uniforms = useDerivedValue(() => {
    const at = position.get();
    const awake = ramp(weave.get(), 0.65, 1);
    return {
      origin: vec(originX, originY),
      scale,
      // The ending line sits higher, so the feet dissolve sooner.
      fade: vec(
        height * (0.735 - 0.055 * ramp(at, END - 0.7, END)),
        height * (0.84 - 0.05 * ramp(at, END - 0.7, END))
      ),
      time: time.get(),
      weave: weave.get(),
      focus: awake * (1 - ramp(at, END - 0.6, END)),
      musc: awake * sectionLight(0, at),
      nutri: sectionLight(1, at),
      hydra: sectionLight(2, at),
      bio: sectionLight(3, at),
      rest: sectionLight(4, at),
      girth: 0,
      tall: 1,
      ghost: vec(0, 0),
      scan: vec(0, 0),
    };
  });
  const figure = [{ translateX: originX }, { translateY: originY }, { scale }];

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
          <Group transform={figure}>
            {arriving.map((path, i) => (
              <Thread key={i} path={path} lead={i === 0} order={i} from="#B9A2F5" to="#EE5FB7" progress={weave} offset={0} />
            ))}
            {journeys.map((journey, j) =>
              journey.paths.map((path, i) => (
                <Thread
                  key={`${j}-${i}`}
                  path={path}
                  lead={i === 0}
                  order={i}
                  from={journey.from}
                  to={journey.to}
                  progress={position}
                  offset={j}
                />
              ))
            )}
          </Group>
          {SECTIONS.map((section, i) => (
            <SectionWords
              key={section.name}
              index={i}
              fonts={{ thin, light, label }}
              frame={{ width, height, k, scale, originY }}
              originX={originX}
              position={position}
              weave={weave}
              time={time}
            />
          ))}
          <Ending fonts={{ thin, light }} width={width} height={height} k={k} position={position} />
        </>
      )}
    </Canvas>
  );
}

type ThreadProps = {
  path: SkPath;
  lead: boolean;
  order: number;
  from: string;
  to: string;
  progress: SharedValue<number>;
  offset: number;
};

/** One strand: a comet of colour with a white core, travelling the length of its path. */
function Thread({ path, lead, order, from, to, progress, offset }: ThreadProps) {
  const lag = lead ? 0 : 0.03 + 0.025 * order;
  const travelled = useDerivedValue(() =>
    Math.min(Math.max((progress.get() - offset - lag) / (1 - lag), 0), 1)
  );
  const start = useDerivedValue(() => ramp(travelled.get(), 0.18, 1));
  const end = useDerivedValue(() => ramp(travelled.get(), 0, 0.82));
  const color = useDerivedValue(() => interpolateColors(travelled.get(), [0.1, 0.9], [from, to]));
  const opacity = useDerivedValue(() => {
    const t = travelled.get();
    return t <= 0 || t >= 1 ? 0 : lead ? 1 : 0.75;
  });
  const wide = lead ? 14 : 7;

  return (
    <Group opacity={opacity} style="stroke" strokeCap="round" strokeJoin="round">
      <Path path={path} start={start} end={end} color={color} strokeWidth={wide * 2} opacity={0.65}>
        <BlurMask blur={lead ? 18 : 11} style="normal" />
      </Path>
      <Path path={path} start={start} end={end} color={color} strokeWidth={wide} />
      <Path path={path} start={start} end={end} color="white" strokeWidth={wide * 0.42} />
    </Group>
  );
}

type WordsProps = {
  index: number;
  fonts: { thin: SkFont; light: SkFont; label: SkFont };
  frame: { width: number; height: number; k: number; scale: number; originY: number };
  originX: number;
  position: SharedValue<number>;
  weave: SharedValue<number>;
  time: SharedValue<number>;
};

/** A section's name, its line, and the dot that points out its part of the body. */
function SectionWords({ index, fonts, frame, originX, position, weave, time }: WordsProps) {
  const { width, height, k, scale, originY } = frame;
  const section = SECTIONS[index];
  const accent = index === 0 ? JOURNEYS[0].from : JOURNEYS[index - 1].to;
  const top = height * 0.13;
  const underline = top + 42 * k;
  const dotY = originY + section.dot[1] * scale;

  const opacity = useDerivedValue(
    () => wordsLight(index, position.get()) * ramp(weave.get(), 0.75, 1)
  );
  // The old name rises away with the thread and the new one follows it up.
  const drift = useDerivedValue(() => [{ translateY: (index - position.get()) * 60 * k }]);
  const dotX = originX + section.dot[0] * scale;
  const leader = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make();
    path.moveTo(LEFT * k + 2, underline);
    path.lineTo(100 * k, underline);
    path.lineTo(dotX, dotY);
    return path.build();
  });
  const drawn = useDerivedValue(() => ramp(opacity.get(), 0.2, 1));
  const pulse = useDerivedValue(() => (12 + 3 * Math.sin(time.get() * 2.4)) * k * drawn.get());

  return (
    <Group opacity={opacity}>
      <Path path={leader} style="stroke" strokeWidth={0.8} color={INK} opacity={0.45} end={drawn} />
      <Circle cx={dotX} cy={dotY} r={pulse} color={accent} opacity={0.24} />
      <Circle cx={dotX} cy={dotY} r={5.5 * k} color="white" />
      <Circle cx={dotX} cy={dotY} r={3.2 * k} color={accent} />
      <Group transform={drift}>
        <Spaced text={section.name} font={fonts.thin} x={LEFT * k} y={top} tracking={5 * k} />
        <Text text={section.label} font={fonts.label} x={LEFT * k + 2} y={top + 26 * k} color={INK} opacity={0.75} />
        <Text
          text={section.line}
          font={fonts.light}
          x={(width - fonts.light.measureText(section.line).width) / 2}
          y={height * 0.8625}
          color={INK}
        />
      </Group>
    </Group>
  );
}

type EndingProps = {
  fonts: { thin: SkFont; light: SkFont };
  width: number;
  height: number;
  k: number;
  position: SharedValue<number>;
};

/** The thread writes HUMA from left to right as it sweeps past. */
function Ending({ fonts, width, height, k, position }: EndingProps) {
  const tracking = 9 * k;
  const nameWidth = spacedWidth(END_NAME, fonts.thin, tracking);
  const left = (width - nameWidth) / 2;
  const written = useDerivedValue(() => ramp(position.get(), END - 0.42, END - 0.02));
  const from = useDerivedValue(() => vec(left + (nameWidth + 90) * written.get() - 90, 0));
  const to = useDerivedValue(() => vec(left + (nameWidth + 90) * written.get(), 0));
  const lineOpacity = useDerivedValue(() => ramp(position.get(), END - 0.25, END));

  return (
    <>
      <Spaced text={END_NAME} font={fonts.thin} x={left} y={height * 0.125} tracking={tracking}>
        <LinearGradient start={from} end={to} colors={[INK, '#8C7BF0', '#EE9AD000']} />
      </Spaced>
      <Text
        text={END_LINE}
        font={fonts.light}
        x={(width - fonts.light.measureText(END_LINE).width) / 2}
        y={height * 0.835}
        color={INK}
        opacity={lineOpacity}
      />
    </>
  );
}

function letterWidths(text: string, font: SkFont) {
  return [...text].map((letter) => font.getGlyphWidths(font.getGlyphIDs(letter))[0]);
}

function spacedWidth(text: string, font: SkFont, tracking: number) {
  return letterWidths(text, font).reduce((sum, w) => sum + w + tracking, -tracking);
}

function Spaced({
  text,
  font,
  x,
  y,
  tracking,
  children,
}: {
  text: string;
  font: SkFont;
  x: number;
  y: number;
  tracking: number;
  children?: React.ReactNode;
}) {
  const widths = letterWidths(text, font);
  return [...text].map((letter, i) => (
    <Text
      key={i}
      text={letter}
      font={font}
      x={x + widths.slice(0, i).reduce((sum, w) => sum + w + tracking, 0)}
      y={y}
      color={INK}>
      {children}
    </Text>
  ));
}
