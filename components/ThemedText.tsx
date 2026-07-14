import { Text, TextProps, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

type Props = TextProps & {
  variant?: 'heading' | 'subheading' | 'body' | 'caption' | 'small' | 'label';
  color?: string;
};

export function ThemedText({ variant = 'body', color, style, ...props }: Props) {
  const { theme } = useTheme();
  const variantStyle = styles[variant];
  const textColor = color || theme.text;

  return <Text style={[variantStyle, { color: textColor }, style]} {...props} />;
}

const styles = StyleSheet.create({
  heading: { fontSize: 28, fontWeight: '700', lineHeight: 34 },
  subheading: { fontSize: 20, fontWeight: '600', lineHeight: 26 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  caption: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
  small: { fontSize: 12, fontWeight: '400', lineHeight: 16 },
  label: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
});
