import React, { useEffect, useRef, useMemo } from 'react';
import {
  View,
  Image,
  Animated,
  ImageSourcePropType,
  ViewStyle,
  StyleProp,
} from 'react-native';

// Seeded pseudo-random for consistent sparkle positions
function seededRandom(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

// Generate sparkle positions concentrated in tree leaf area
function generateSparkles(count: number) {
  const sparkles = [];
  for (let i = 0; i < count; i++) {
    const r1 = seededRandom(i * 3 + 1);
    const r2 = seededRandom(i * 3 + 2);
    const r3 = seededRandom(i * 3 + 3);
    const r4 = seededRandom(i * 7 + 5);

    // Concentrate in the leaf/canopy area (x: 0.15–0.85, y: 0.05–0.55)
    const x = 0.15 + r1 * 0.70;
    const y = 0.05 + r2 * 0.50;
    const size = 2 + r3 * 5;
    const delay = r4 * 4000;

    sparkles.push({ x, y, size, delay });
  }
  return sparkles;
}

interface ShimmerLogoProps {
  source: ImageSourcePropType;
  size?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

const Sparkle = ({
  x,
  y,
  delay,
  sparkleSize,
  logoSize,
}: {
  x: number;
  y: number;
  delay: number;
  sparkleSize: number;
  logoSize: number;
}) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.delay(800 + delay * 0.3),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay]);

  const opacity = anim;
  const scale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const left = x * logoSize - sparkleSize / 2;
  const top = y * logoSize - sparkleSize / 2;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left,
        top,
        width: sparkleSize,
        height: sparkleSize,
        opacity,
        transform: [{ scale }],
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {/* Horizontal line */}
      <View
        style={{
          position: 'absolute',
          width: sparkleSize,
          height: 1,
          backgroundColor: 'rgba(255,255,255,0.9)',
          borderRadius: 1,
        }}
      />
      {/* Vertical line */}
      <View
        style={{
          position: 'absolute',
          width: 1,
          height: sparkleSize,
          backgroundColor: 'rgba(255,255,255,0.9)',
          borderRadius: 1,
        }}
      />
      {/* Center glow */}
      <View
        style={{
          width: sparkleSize * 0.5,
          height: sparkleSize * 0.5,
          borderRadius: sparkleSize * 0.25,
          backgroundColor: 'rgba(255,255,255,0.95)',
          shadowColor: '#fff',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.8,
          shadowRadius: 3,
        }}
      />
    </Animated.View>
  );
};

const ShimmerLogo = ({
  source,
  size = 110,
  borderRadius = 28,
  style,
}: ShimmerLogoProps) => {
  const sparkles = useMemo(() => generateSparkles(160), []);

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius,
          overflow: 'hidden',
        },
        style,
      ]}>
      <Image
        source={source}
        style={{ width: size, height: size, borderRadius }}
      />
      {sparkles.map((sparkle, i) => (
        <Sparkle
          key={i}
          x={sparkle.x}
          y={sparkle.y}
          delay={sparkle.delay}
          sparkleSize={sparkle.size}
          logoSize={size}
        />
      ))}
    </View>
  );
};

export default ShimmerLogo;
