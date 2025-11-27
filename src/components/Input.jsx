import React, { useRef, useState } from 'react';
import { TextInput, StyleSheet, View, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function Input({ iconName, placeholder, ...rest }) {
    const [isFocused, setIsFocused] = useState(false);
    // Animación para el color del borde al enfocar
    const borderColor = useRef(new Animated.Value(0)).current;

    const handleFocus = () => {
        setIsFocused(true);
        Animated.timing(borderColor, {
            toValue: 1,
            duration: 300,
            useNativeDriver: false,
        }).start();
    };

    const handleBlur = () => {
        setIsFocused(false);
        Animated.timing(borderColor, {
            toValue: 0,
            duration: 300,
            useNativeDriver: false,
        }).start();
    };

    const animatedBorderColor = borderColor.interpolate({
        inputRange: [0, 1],
        outputRange: ['#e2e8f0', '#05c46b'], // Color de foco vibrante
    });

    return (
        <Animated.View style={[styles.container, { borderColor: animatedBorderColor }]}>
            <Ionicons 
                name={iconName} 
                size={20} 
                color={isFocused ? '#05c46b' : '#94a3b8'} 
                style={styles.icon}
            />
            <TextInput
                style={styles.input}
                placeholder={placeholder}
                placeholderTextColor="#94a3b8"
                onFocus={handleFocus}
                onBlur={handleBlur}
                {...rest}
            />
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        paddingHorizontal: 15,
        borderWidth: 2,
        marginBottom: 20,
        // Sombra suave
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    icon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        height: 55,
        fontSize: 16,
        color: '#1e293b',
    },
});