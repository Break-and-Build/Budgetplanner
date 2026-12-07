import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

interface CategoryIconProps {
  color: string;
  emoji?: string;
  /** Diameter in points. Default 24. For <14 the emoji falls back to a plain dot. */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Larger category marker used on surfaces with room — chips, review cards,
 * detail headers. Renders an emoji inside a color ring when the category has
 * one; otherwise a filled color disc at the same size. Below 14pt the emoji
 * is unreadable, so the component degrades to a plain disc (match CategoryDot).
 */
export function CategoryIcon({ color, emoji, size = 24, style }: CategoryIconProps) {
  const useEmoji = Boolean(emoji) && size >= 14;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: useEmoji ? 'transparent' : color,
          borderWidth: useEmoji ? Math.max(1.5, size / 16) : 0,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      {useEmoji ? (
        <Text
          allowFontScaling={false}
          style={{ fontSize: size * 0.58, lineHeight: size }}
        >
          {emoji}
        </Text>
      ) : null}
    </View>
  );
}
