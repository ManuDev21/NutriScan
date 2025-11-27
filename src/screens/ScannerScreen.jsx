import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image, Modal, TouchableOpacity, ScrollView, Animated } from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { fetchProductByBarcode } from '../api/services';
import Button from '../components/Button';

export default function ScannerScreen({ navigation }) {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Animación de la línea de escaneo
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  const startScanAnimation = () => {
    scanLineAnim.setValue(0);
    Animated.loop(
        Animated.timing(scanLineAnim, {
            toValue: 1,
            duration: 2500, // Duración del ciclo de escaneo
            useNativeDriver: true,
        })
    ).start();
  };

  useEffect(() => {
    // Solicita permisos de la cámara
    const getCameraPermissions = async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    };
    getCameraPermissions();
    
    // Inicia la animación al montar
    startScanAnimation(); 
    
    // Detiene la animación al salir de la pantalla
    const unsubscribeBlur = navigation.addListener('blur', () => scanLineAnim.stopAnimation());
    // Reinicia el estado al entrar en la pantalla
    const unsubscribeFocus = navigation.addListener('focus', () => {
        setScanned(false);
        setProduct(null);
        startScanAnimation();
    });
    
    return () => {
        unsubscribeBlur();
        unsubscribeFocus();
    };
  }, [navigation]); // Dependencias para manejar focus/blur

  const handleBarCodeScanned = async ({ data }) => {
    if (scanned) return; 

    scanLineAnim.stopAnimation(); 
    setScanned(true);
    setLoading(true);
    
    const result = await fetchProductByBarcode(data);
    setProduct(result);
    setLoading(false);
  };

  const handleClose = () => {
      setProduct(null);
      setScanned(false); 
      startScanAnimation(); // Reanuda la animación
  };

  if (hasPermission === null) return <Text style={styles.permissionText}>Solicitando permiso de cámara...</Text>;
  if (hasPermission === false) return <Text style={styles.permissionText}>No hay acceso a la cámara. Por favor, habilítalo en la configuración.</Text>;

  // Interpolación para mover la línea de escaneo de arriba abajo
  const scanLineY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 200], // Mueve la línea dentro de la caja de escaneo (200px de alto)
  });

  return (
    <View style={styles.container}>
      <CameraView
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_e"] }}
        style={StyleSheet.absoluteFillObject}
      />
      
      {/* Botón de cierre superior */}
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      {/* Overlay de Escaneo */}
      <View style={styles.overlay}>
        <View style={styles.scanBox}>
            <Animated.View style={[styles.scanLine, { transform: [{ translateY: scanLineY }] }]} />
        </View>
        <Text style={styles.text}>Apunta al código de barras (EAN-13)</Text>
      </View>

      {/* Indicador de Carga */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#05c46b" />
          <Text style={{color:'white', marginTop: 10, fontWeight: 'bold'}}>Analizando producto...</Text>
        </View>
      )}

      {/* Modal de Resultados */}
      {product && (
        <Modal animationType="slide" transparent={true} visible={true} onRequestClose={handleClose}>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <ScrollView showsVerticalScrollIndicator={false}>
                {product.found ? (
                  <ProductResult product={product} />
                ) : (
                  <Text style={styles.errorText}>❌ Producto no encontrado ❌</Text>
                )}
              </ScrollView>
              
              <View style={styles.footerButton}>
                <Button title="Escanear Otro Código" onPress={handleClose} />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

// Subcomponente para mostrar el resultado del producto
const ProductResult = ({ product }) => (
    <View style={{ alignItems: 'center', paddingBottom: 20 }}>
        <Image 
          source={{ uri: product.image }} 
          style={styles.productImage} 
          onError={(e) => console.log('Error loading image:', e.nativeEvent.error)} 
        />
        <Text style={styles.productName}>{product.name}</Text>
        <Text style={styles.productBrand}>Marca: {product.brand}</Text>
        
        <Text style={[styles.nutriscoreBadge, {backgroundColor: getNutriScoreColor(product.nutriscore)}]}>
            NutriScore: {product.nutriscore}
        </Text>

        <Text style={styles.nutriSectionTitle}>Información Nutricional (por 100g)</Text>
        <View style={styles.nutriGrid}>
            <NutriDetail label="Calorías" value={product.calories} unit="kcal" icon="flame" />
            <NutriDetail label="Proteínas" value={product.proteins} unit="g" icon="nutrition" />
            <NutriDetail label="Carbs" value={product.carbs} unit="g" icon="fast-food" />
            <NutriDetail label="Grasas" value={product.fat} unit="g" icon="speedometer" />
            <NutriDetail label="Azúcares" value={product.sugars} unit="g" icon="heart" />
            <NutriDetail label="Sodio (Sal)" value={product.salt} unit="g" icon="water" />
        </View>
    </View>
);

// Subcomponente para mostrar detalles nutricionales
const NutriDetail = ({ label, value, unit, icon }) => (
    <View style={styles.nutriDetail}>
        <Ionicons name={icon} size={20} color="#1e293b" />
        <Text style={styles.detailValue}>{Math.round(value)} {unit}</Text>
        <Text style={styles.detailLabel}>{label}</Text>
    </View>
);

// Función para asignar color basado en NutriScore
const getNutriScoreColor = (score) => {
    switch(score) {
        case 'A': return '#05c46b'; // Verde oscuro
        case 'B': return '#84cc16'; // Verde claro
        case 'C': return '#facc15'; // Amarillo
        case 'D': return '#f97316'; // Naranja
        case 'E': return '#ff4d4d'; // Rojo
        default: return '#94a3b8'; // Gris
    }
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'column', justifyContent: 'center', backgroundColor: '#000' },
  permissionText: { color: 'white', textAlign: 'center', padding: 20, fontSize: 18 },
  backButton: { position: 'absolute', top: 50, left: 20, zIndex: 10, padding: 10, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 15 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  scanBox: { width: 300, height: 200, borderWidth: 4, borderColor: '#05c46b', borderRadius: 20, overflow: 'hidden' },
  scanLine: { position: 'absolute', width: '100%', height: 5, backgroundColor: '#ff4d4d', opacity: 0.8 },
  text: { color: 'white', marginTop: 30, fontSize: 16, backgroundColor: 'rgba(0,0,0,0.7)', padding: 10, borderRadius: 10, fontWeight: 'bold' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center', alignItems: 'center', zIndex: 5 },
  modalContainer: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalContent: { backgroundColor: '#f8fafc', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, height: '70%', elevation: 20 },
  productImage: { width: 150, height: 150, resizeMode: 'contain', marginBottom: 15, borderRadius: 15, backgroundColor: '#fff', elevation: 5 },
  productName: { fontSize: 26, fontWeight: '900', textAlign: 'center', color: '#1e293b', marginBottom: 5 },
  productBrand: { fontSize: 16, color: '#64748b', marginBottom: 20 },
  nutriscoreBadge: { fontSize: 18, fontWeight: 'bold', color: 'white', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 25, marginBottom: 25, shadowOpacity: 0.5, elevation: 5 },
  nutriSectionTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 15, alignSelf: 'flex-start' },
  nutriGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%' },
  nutriDetail: { width: '48%', backgroundColor: 'white', padding: 15, borderRadius: 15, marginBottom: 15, alignItems: 'center', elevation: 3 },
  detailValue: { fontSize: 22, fontWeight: 'bold', color: '#1e293b', marginTop: 5 },
  detailLabel: { fontSize: 12, color: '#64748b', marginTop: 3 },
  errorText: { fontSize: 18, color: '#ff4d4d', marginBottom: 20, textAlign: 'center', paddingTop: 50, fontWeight: 'bold' },
  footerButton: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#e2e8f0' }
});