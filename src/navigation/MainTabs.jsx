import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';

import HomeScreen from '../screens/HomeScreen';
import BMIScreen from '../screens/BMIScreen';
import ScannerScreen from '../screens/ScannerScreen';
import RecipesScreen from '../screens/RecipesScreen';

const Tab = createBottomTabNavigator();

// Componente personalizado para el botón central (Scanner)
const CustomScannerButton = ({ children, onPress }) => (
  <TouchableOpacity
    style={styles.scannerButtonContainer}
    onPress={onPress}
    activeOpacity={0.9}
  >
    <View style={styles.scannerButton}>
      {children}
    </View>
  </TouchableOpacity>
);

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#05c46b', 
        tabBarInactiveTintColor: '#94a3b8',
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarStyle: styles.tabBar,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Inicio') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'IMC') iconName = focused ? 'calculator' : 'calculator-outline';
          else if (route.name === 'Recetas') iconName = focused ? 'restaurant' : 'restaurant-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Inicio" component={HomeScreen} />
      <Tab.Screen name="IMC" component={BMIScreen} />
      <Tab.Screen 
        name="Scanner" 
        component={ScannerScreen} 
        options={{ 
          // Etiqueta y color para el botón de escaneo
          tabBarLabel: ({ focused }) => <Text style={{ color: focused ? '#05c46b' : '#94a3b8', fontSize: 12, fontWeight: '600' }}>Escanear</Text>,
          tabBarIcon: () => <Ionicons name="scan-circle" size={30} color="#fff" />,
          tabBarButton: (props) => <CustomScannerButton {...props} />, // Usa el botón personalizado
        }} 
      />
      <Tab.Screen name="Recetas" component={RecipesScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: { 
    height: 75, 
    paddingBottom: 10, 
    paddingTop: 10,
    backgroundColor: '#fff',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    position: 'absolute',
    borderTopWidth: 0,
    overflow: 'hidden',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 8,
  },
  scannerButtonContainer: {
    top: -20, 
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerButton: {
    width: 65,
    height: 65,
    borderRadius: 35,
    backgroundColor: '#ff4d4d', 
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ff4d4d',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 15,
  }
});