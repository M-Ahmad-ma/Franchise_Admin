import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  View,
  type ImageResizeMode,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

interface SkeletonImageProps {
  uri?: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  fallback?: React.ReactNode;
  accessibilityLabel?: string;
  headers?: Record<string, string>;
}

/**
 * Image with a skeleton block and a moving shimmer until it loads.
 *
 * The fallback is painted when the URI is missing or the request fails, so a
 * broken avatar/logo does not leave an empty coloured box. The shimmer is a
 * single translucent band translated with the native driver; the base block
 * stays underneath so the effect reads as a loading pulse rather than a flicker.
 */
export function SkeletonImage({
  uri,
  style,
  imageStyle,
  resizeMode = 'cover',
  fallback,
  accessibilityLabel,
  headers,
}: SkeletonImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState(0);
  const shimmer = useRef(new Animated.Value(0)).current;
  const trimmed = (uri ?? '').trim();
  const hasUri = trimmed.length > 0;

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [trimmed]);

  useEffect(() => {
    if (!hasUri || loaded || failed) {
      return;
    }
    shimmer.setValue(0);
    const animation = Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [failed, hasUri, loaded, shimmer]);

  const travel = Math.max(width, 1);
  const translateX = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-travel, travel],
  });

  return (
    <View
      style={[styles.container, style]}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {hasUri && !failed ? (
        <Image
          source={{ uri: trimmed, headers }}
          style={[
            StyleSheet.absoluteFill,
            styles.image,
            { opacity: loaded ? 1 : 0 },
            imageStyle,
          ]}
          resizeMode={resizeMode}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setFailed(true);
          }}
          accessibilityLabel={accessibilityLabel}
        />
      ) : null}

      {!hasUri || failed ? (
        <View style={styles.fallback}>{fallback}</View>
      ) : null}

      {hasUri && !loaded && !failed ? (
        <>
          <View style={styles.skeleton} />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shimmer,
              {
                width: Math.max(width * 0.55, 24),
                transform: [{ translateX }],
              },
            ]}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#E9EDF5',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeleton: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#E9EDF5',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.62)',
  },
});
