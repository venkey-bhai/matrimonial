import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface StatusBannerProps {
  message: string;
}

export function StatusBanner({ message }: StatusBannerProps) {
  return (
    <View style={styles.banner}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FDE047',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  text: {
    color: '#1F2937',
    fontSize: 13,
    lineHeight: 18,
  },
});
