import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function Button({ onPress, title, loading = false, iconName }) {
  
  return (
    <TouchableOpacity 
      style={styles.button} 
      onPress={onPress} 
      disabled={loading}
      activeOpacity={0.7} // Efecto de presión
    >
      {loading ? (
        <ActivityIndicator color="#fff" size="small" />
      ) : (
        <>
          {iconName && 
            <Ionicons 
              name={iconName} 
              size={20} 
              color="#fff" 
              style={{ marginRight: 10 }}
            />
          }
          <Text style={styles.text}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: 16,
    borderRadius: 15, // Más redondeado
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: '#05c46b', // Verde vibrante
    // Sombra profunda para un look 3D
    shadowColor: "#05c46b",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 10,
  },
  text: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800', // Más grueso
    textTransform: 'uppercase',
  },
});