import React, { useState, useRef, useEffect } from 'react';
import { 
    View, Text, TextInput, StyleSheet, Keyboard, ScrollView, Animated, 
    FlatList, Image, TouchableOpacity, ActivityIndicator, Dimensions, Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

// =======================================================
// UTILS & API HELPERS
// =======================================================

const API_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

// Lógica de cálculo y clasificación del IMC
const calculateBMI = (weight, heightCm) => {
    const heightM = heightCm / 100;
    const bmi = (weight / (heightM * heightM)).toFixed(1);

    let status = '';
    let color = '';

    if (bmi < 18.5) {
        status = 'Bajo Peso';
        color = '#38bdf8'; // Azul
    } else if (bmi >= 18.5 && bmi <= 24.9) {
        status = 'Peso Normal';
        color = '#05c46b'; // Verde
    } else if (bmi >= 25 && bmi <= 29.9) {
        status = 'Sobrepeso';
        color = '#fbbf24'; // Amarillo
    } else { // bmi >= 30
        status = 'Obesidad';
        color = '#ff4d4d'; // Rojo
    }

    return { bmi, status, color };
};

// Mapea el estado de salud a una categoría de receta
const getRecipeCategoryByStatus = (status) => {
    switch (status) {
        case 'Bajo Peso':
            return 'Chicken'; // Alto en proteína para ganar masa
        case 'Peso Normal':
            return 'Dessert'; 
        case 'Sobrepeso':
        case 'Obesidad':
            return 'Vegetarian'; // Opciones bajas en calorías y grasas
        default:
            return 'Seafood';
    }
};

// Función para obtener las recetas (limitada a 3 para recomendaciones)
const fetchRecipesByCategory = async (category) => {
    const url = `${API_BASE_URL}/filter.php?c=${category}`;
    try {
        const response = await fetch(url);
        const data = await response.json();
        return data.meals ? data.meals.slice(0, 3) : [];
    } catch (error) {
        console.error("Error fetching recipes:", error);
        return [];
    }
};

// Función para obtener los detalles de una receta por ID
const fetchRecipeDetails = async (idMeal) => {
    try {
        const response = await fetch(`${API_BASE_URL}/lookup.php?i=${idMeal}`);
        const data = await response.json();
        return data.meals ? data.meals[0] : null;
    } catch (error) {
        console.error("Error fetching recipe details:", error);
        return null;
    }
};


// =======================================================
// COMPONENTE: RecipeDetailModal (Ventana emergente)
// =======================================================
const RecipeDetailModal = ({ isVisible, recipeId, onClose }) => {
    const [recipeDetails, setRecipeDetails] = useState(null);
    const [detailLoading, setDetailLoading] = useState(true);

    // Animación para el contenido del modal
    const contentAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isVisible && recipeId) {
            setDetailLoading(true);
            setRecipeDetails(null); // Limpiar detalles anteriores
            contentAnim.setValue(0); // Reiniciar animación

            const loadDetails = async () => {
                const details = await fetchRecipeDetails(recipeId);
                setRecipeDetails(details);
                setDetailLoading(false);
                
                // Animación de entrada
                Animated.timing(contentAnim, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }).start();
            };
            loadDetails();
        }
    }, [isVisible, recipeId]);

    const getIngredients = (details) => {
        const ingredients = [];
        for (let i = 1; i <= 20; i++) {
            const ingredient = details[`strIngredient${i}`];
            const measure = details[`strMeasure${i}`];
            if (ingredient && ingredient.trim() !== "" && ingredient.trim() !== " " && ingredient.trim() !== null) {
                ingredients.push(`• ${measure || ''} ${ingredient}`);
            }
        }
        return ingredients;
    };

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={isVisible}
            onRequestClose={onClose}
        >
            <View style={modalStyles.modalOverlay}>
                <Animated.View 
                    style={[
                        modalStyles.modalContent, 
                        { 
                            maxHeight: height * 0.9,
                            transform: [{ 
                                scale: contentAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.8, 1],
                                })
                            }]
                        }
                    ]}
                >
                    
                    <TouchableOpacity style={modalStyles.closeButton} onPress={onClose}>
                        <Ionicons name="close-circle" size={36} color="#ff4d4d" />
                    </TouchableOpacity>

                    {detailLoading ? (
                        <View style={modalStyles.modalLoader}>
                            <ActivityIndicator size="large" color="#05c46b" />
                            <Text style={modalStyles.loadingText}>Cargando receta...</Text>
                        </View>
                    ) : recipeDetails ? (
                        <ScrollView contentContainerStyle={modalStyles.scrollContent} showsVerticalScrollIndicator={false}>
                            <Text style={modalStyles.detailTitle}>{recipeDetails.strMeal}</Text>
                            
                            <Image 
                                source={{ uri: recipeDetails.strMealThumb }} 
                                style={modalStyles.detailImage}
                            />
                            
                            {/* Ingredientes */}
                            <Text style={modalStyles.sectionTitle}>Ingredientes</Text>
                            <View style={modalStyles.ingredientsList}>
                                {getIngredients(recipeDetails).map((ing, index) => (
                                    <Text key={index} style={modalStyles.ingredientText}>
                                        {ing}
                                    </Text>
                                ))}
                            </View>

                            {/* Instrucciones */}
                            <Text style={modalStyles.sectionTitle}>Preparación</Text>
                            <Text style={modalStyles.instructionsText}>
                                {recipeDetails.strInstructions.replace(/\r\n/g, '\n\n')}
                            </Text>
                            
                        </ScrollView>
                    ) : (
                        <View style={modalStyles.modalLoader}>
                            <Text style={modalStyles.errorText}>No se pudieron cargar los detalles de la receta.</Text>
                        </View>
                    )}
                </Animated.View>
            </View>
        </Modal>
    );
};


// =======================================================
// COMPONENTE PRINCIPAL: BMIScreen
// =======================================================

export default function BMIScreen() {
    const [height, setHeight] = useState('');
    const [weight, setWeight] = useState('');
    const [result, setResult] = useState(null);
    const [recommendedRecipes, setRecommendedRecipes] = useState([]);
    const [recipeLoading, setRecipeLoading] = useState(false);
    
    // Estados del Modal
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedRecipeId, setSelectedRecipeId] = useState(null);

    // Animación para el resultado (aparecer y rebotar)
    const resultAnim = useRef(new Animated.Value(0)).current;

    // Handlers para el Modal
    const handleViewRecipe = (idMeal) => {
        setSelectedRecipeId(idMeal);
        setModalVisible(true);
    };

    const handleCloseModal = () => {
        setModalVisible(false);
        setSelectedRecipeId(null);
    };


    const handleCalculate = async () => {
        Keyboard.dismiss();
        const h = parseFloat(height);
        const w = parseFloat(weight);

        if (h > 0 && w > 0) {
            const bmiResult = calculateBMI(w, h); 
            setResult(bmiResult);
            
            // --- LÓGICA DE RECETAS ---
            setRecipeLoading(true);
            const category = getRecipeCategoryByStatus(bmiResult.status);
            const recipes = await fetchRecipesByCategory(category);
            setRecommendedRecipes(recipes);
            setRecipeLoading(false);
            // --------------------------------

            // Inicia animación del resultado
            resultAnim.setValue(0);
            Animated.spring(resultAnim, {
                toValue: 1,
                friction: 5, 
                tension: 40, 
                useNativeDriver: true,
            }).start();

        } else {
            setResult({ bmi: '0.0', status: 'Datos Inválidos', color: '#94a3b8' });
            setRecommendedRecipes([]);
            setRecipeLoading(false);
        }
    };

    const animatedStyle = result ? {
        opacity: resultAnim,
        transform: [
            { scale: resultAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.8, 1],
            }) },
            { translateY: resultAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
            }) }
        ],
    } : {};

    const getProgressLevel = (status) => {
        switch (status) {
            case 'Bajo Peso': return 0.2;
            case 'Peso Normal': return 0.5;
            case 'Sobrepeso': return 0.75;
            case 'Obesidad': return 1.0;
            default: return 0;
        }
    };

    // Componente estático de la gráfica de progreso
    const ProgressChart = ({ status, color }) => {
        const level = getProgressLevel(status);
        
        // Calcular la posición del marcador de manera más precisa
        // (Ancho total - padding horizontal)
        const trackWidth = width - 80; 
        // Usar un valor intermedio de 0 a 1 para posicionar el marcador
        const markerOffset = (level * trackWidth) - (chartStyles.bmiMarker.width / 2);


        return (
            <View style={chartStyles.chartContainer}>
                <Text style={chartStyles.chartTitle}>Guía de Progreso Corporal</Text>
                
                <View style={chartStyles.progressBarBackground}>
                    {/* Marcadores de Rango */}
                    <View style={[chartStyles.rangeMarker, { left: '18.5%', backgroundColor: '#4ade80' }]} />
                    <View style={[chartStyles.rangeMarker, { left: '25%', backgroundColor: '#facc15' }]} />
                    <View style={[chartStyles.rangeMarker, { left: '30%', backgroundColor: '#f87171' }]} />
                    <Text style={chartStyles.labelLow}>Bajo</Text>
                    <Text style={chartStyles.labelNormal}>Normal</Text>
                    <Text style={chartStyles.labelOver}>Sobre</Text>
                    <Text style={chartStyles.labelObese}>Obeso</Text>
                </View>

                {/* El marcador actual del IMC */}
                <View style={[
                    chartStyles.bmiMarker,
                    { 
                        backgroundColor: color,
                        // Posicionamiento dinámico basado en el nivel
                        transform: [{ translateX: markerOffset }],
                    }
                ]}>
                    <Text style={chartStyles.markerText}>Tú aquí</Text>
                </View>
                
                <Text style={[chartStyles.currentStatus, { color: color }]}>
                    Tu estado actual es: {status}
                </Text>
            </View>
        );
    };


    // Renderizado de las recetas recomendadas (ACTUALIZADO con botón de Ver Receta)
    const renderRecipeItem = ({ item }) => (
        <TouchableOpacity 
            style={recipeStyles.recipeCard} 
            activeOpacity={0.8}
            onPress={() => handleViewRecipe(item.idMeal)} // <--- Llama al modal
        >
            <Image 
                source={{ uri: item.strMealThumb }} 
                style={recipeStyles.recipeImage} 
                onError={() => console.log('Error loading recipe image')}
            />
            <View style={recipeStyles.recipeContent}>
                <Text style={recipeStyles.recipeTitle} numberOfLines={2}>{item.strMeal}</Text>
                <View style={recipeStyles.viewRecipeButton}>
                    <Text style={recipeStyles.viewRecipeText}>Ver Receta</Text>
                    <Ionicons name="restaurant-outline" size={14} color="#05c46b" style={{marginLeft: 5}}/>
                </View>
            </View>
        </TouchableOpacity>
    );


    return (
        <ScrollView contentContainerStyle={styles.scrollContainer} style={{backgroundColor: '#f8fafc'}}>
            <View style={styles.container}>
                <Text style={styles.title}>Calculadora IMC</Text>
                <Text style={styles.subtitle}>Mide tu salud con el Índice de Masa Corporal</Text>
                
                <View style={styles.inputCard}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Altura (cm)</Text>
                        <TextInput 
                            style={styles.input} 
                            keyboardType="numeric" 
                            placeholder="Ej. 175"
                            value={height}
                            onChangeText={setHeight}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Peso (kg)</Text>
                        <TextInput 
                            style={styles.input} 
                            keyboardType="numeric" 
                            placeholder="Ej. 70"
                            value={weight}
                            onChangeText={setWeight}
                        />
                    </View>
                </View>

                <TouchableOpacity 
                    style={styles.calculateButton} 
                    onPress={handleCalculate}
                    activeOpacity={0.8}
                >
                    <Ionicons name="flash-outline" size={24} color="white" style={{marginRight: 10}} />
                    <Text style={styles.calculateButtonText}>Calcular Mi IMC</Text>
                </TouchableOpacity>

                {result && (
                    <Animated.View style={[styles.resultSection, animatedStyle]}>
                        
                        {/* Resultado IMC */}
                        <View style={[styles.resultCard, { borderLeftColor: result.color }]}>
                            <Ionicons name="body-outline" size={36} color={result.color} style={{marginBottom: 10}} />
                            <Text style={styles.resultValue}>{result.bmi}</Text>
                            <Text style={[styles.resultStatus, { color: result.color }]}>{result.status}</Text>
                            <Text style={styles.resultTip}>
                                El IMC es una guía, consulta a un profesional para un diagnóstico completo.
                            </Text>
                        </View>
                        
                        {/* Gráfica de Progreso */}
                        <ProgressChart status={result.status} color={result.color} />

                        {/* Recomendaciones de Recetas */}
                        <View style={recipeStyles.recommendationContainer}>
                            <Text style={recipeStyles.recommendationTitle}>Recomendaciones de Salud</Text>
                            {recipeLoading ? (
                                <View style={recipeStyles.loadingContainer}>
                                    <ActivityIndicator size="small" color="#05c46b" />
                                    <Text style={recipeStyles.loadingText}>Buscando recetas...</Text>
                                </View>
                            ) : recommendedRecipes.length > 0 ? (
                                <FlatList
                                    data={recommendedRecipes}
                                    keyExtractor={(item) => item.idMeal}
                                    renderItem={renderRecipeItem}
                                    horizontal={true}
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={{paddingHorizontal: 5}}
                                />
                            ) : (
                                <Text style={recipeStyles.noRecipes}>No se encontraron recetas saludables para tu estado.</Text>
                            )}
                        </View>

                    </Animated.View>
                )}
            </View>

            {/* MODAL DE DETALLE DE RECETA */}
            <RecipeDetailModal
                isVisible={modalVisible}
                recipeId={selectedRecipeId}
                onClose={handleCloseModal}
            />
        </ScrollView>
    );
}

// =======================================================
// ESTILOS DE PANTALLA
// =======================================================

const styles = StyleSheet.create({
    scrollContainer: { flexGrow: 1, paddingVertical: 40, paddingHorizontal: 20, backgroundColor: '#f8fafc' },
    container: { flex: 1, backgroundColor: '#f8fafc' },
    title: { fontSize: 32, fontWeight: '900', color: '#1e293b', textAlign: 'center' },
    subtitle: { fontSize: 16, color: '#64748b', marginBottom: 30, textAlign: 'center' },
    inputCard: { backgroundColor: 'white', padding: 25, borderRadius: 25, marginBottom: 30, elevation: 8, shadowColor: '#1e293b', shadowOpacity: 0.1, shadowRadius: 10 },
    inputGroup: { marginBottom: 15 },
    label: { fontSize: 16, color: '#64748b', marginBottom: 8, fontWeight: '600' },
    input: { 
        backgroundColor: '#f1f5f9', 
        padding: 15, 
        borderRadius: 15, 
        fontSize: 18, 
        borderWidth: 1, 
        borderColor: '#e2e8f0',
        color: '#1e293b',
        fontWeight: 'bold',
    },
    calculateButton: {
        backgroundColor: '#05c46b',
        padding: 18,
        borderRadius: 15,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        elevation: 10,
        shadowColor: '#05c46b', // Sombra más pronunciada
        shadowOpacity: 0.5,
        shadowRadius: 15,
        marginBottom: 30,
    },
    calculateButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: '800',
    },
    resultSection: {
        paddingTop: 10,
    },
    resultCard: { 
        padding: 25, 
        backgroundColor: '#fff', 
        borderRadius: 20, 
        borderLeftWidth: 8, 
        shadowColor: "#000", 
        shadowOpacity: 0.1, 
        shadowRadius: 5, 
        elevation: 5, 
        alignItems: 'center',
        marginBottom: 30
    },
    resultValue: { fontSize: 60, fontWeight: '900', color: '#1e293b', lineHeight: 65 },
    resultStatus: { fontSize: 24, fontWeight: '700', marginTop: 5 },
    resultTip: { fontSize: 12, color: '#94a3b8', marginTop: 15, textAlign: 'center' }
});

// =======================================================
// ESTILOS DE GRÁFICA
// =======================================================
const chartStyles = StyleSheet.create({
    chartContainer: {
        backgroundColor: 'white',
        padding: 20,
        borderRadius: 20,
        elevation: 5,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 5,
        marginBottom: 30,
        alignItems: 'center',
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1e293b',
        marginBottom: 20, // Aumentar espacio
    },
    progressBarBackground: {
        height: 10, // Barra más delgada
        width: '100%',
        backgroundColor: '#e2e8f0',
        borderRadius: 5,
        marginBottom: 10,
        flexDirection: 'row',
        overflow: 'hidden',
        position: 'relative',
    },
    rangeMarker: {
        height: '100%',
        width: '6.5%', 
        position: 'absolute',
        opacity: 0.7,
        top: 0,
        zIndex: 1,
    },
    bmiMarker: {
        position: 'absolute',
        top: 35, // Ajustar posición vertical
        width: 60,
        height: 25,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
        // Usamos transform en el componente principal para posicionar
    },
    markerText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: 'white',
    },
    currentStatus: {
        fontSize: 16,
        fontWeight: '700',
        marginTop: 40,
        textAlign: 'center',
    },
    labelLow: { position: 'absolute', top: 5, left: 10, fontSize: 10, color: '#38bdf8' },
    labelNormal: { position: 'absolute', top: 5, left: '20%', fontSize: 10, color: '#05c46b' },
    labelOver: { position: 'absolute', top: 5, left: '60%', fontSize: 10, color: '#fbbf24' },
    labelObese: { position: 'absolute', top: 5, right: 10, fontSize: 10, color: '#ff4d4d' },
});

// =======================================================
// ESTILOS DE RECETAS
// =======================================================

const recipeStyles = StyleSheet.create({
    recommendationContainer: {
        marginBottom: 50,
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 20,
        elevation: 5,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 5,
    },
    recommendationTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1e293b',
        marginBottom: 15,
        borderBottomWidth: 2,
        borderBottomColor: '#f1f5f9',
        paddingBottom: 10,
    },
    loadingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    loadingText: {
        marginLeft: 10,
        color: '#64748b',
    },
    noRecipes: {
        textAlign: 'center',
        color: '#94a3b8',
        padding: 10,
    },
    recipeCard: {
        width: 150,
        marginRight: 15,
        backgroundColor: 'white',
        borderRadius: 15,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        elevation: 3,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 5,
    },
    recipeImage: {
        width: '100%',
        height: 100,
        resizeMode: 'cover',
    },
    recipeContent: {
        padding: 10,
        justifyContent: 'space-between',
        flex: 1,
    },
    recipeTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1e293b',
        minHeight: 35,
        marginBottom: 8,
    },
    viewRecipeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#e6fffa', // Fondo muy claro para el botón
        paddingVertical: 5,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#05c46b',
    },
    viewRecipeText: {
        fontSize: 12,
        color: '#05c46b',
        fontWeight: 'bold',
    }
});


// =======================================================
// ESTILOS DE MODAL
// =======================================================

const modalStyles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    modalContent: {
        width: width * 0.9,
        backgroundColor: 'white',
        borderRadius: 25,
        padding: 20,
        elevation: 20,
        position: 'relative',
        shadowColor: '#000',
        shadowOpacity: 0.5,
        shadowRadius: 15,
    },
    closeButton: {
        position: 'absolute',
        top: 15,
        right: 15,
        zIndex: 10,
        backgroundColor: 'white',
        borderRadius: 50,
    },
    modalLoader: {
        minHeight: height * 0.3,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10, 
        color: '#64748b', 
        fontWeight: 'bold'
    },
    scrollContent: {
        paddingTop: 10,
        paddingBottom: 40,
    },
    detailTitle: {
        fontSize: 26,
        fontWeight: '900',
        color: '#1e293b',
        marginBottom: 15,
        textAlign: 'center',
    },
    detailImage: {
        width: '100%',
        height: 200,
        borderRadius: 15,
        marginBottom: 20,
        resizeMode: 'cover',
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#ff4d4d',
        marginTop: 20,
        marginBottom: 10,
        borderBottomWidth: 3,
        borderBottomColor: '#fecaca',
        paddingBottom: 5,
    },
    ingredientsList: {
        paddingLeft: 10,
    },
    ingredientText: {
        fontSize: 15,
        color: '#334155',
        lineHeight: 28,
        paddingLeft: 5,
        borderLeftWidth: 2,
        borderLeftColor: '#f1f5f9',
        marginBottom: 5,
    },
    instructionsText: {
        fontSize: 16,
        color: '#334155',
        lineHeight: 25,
        marginTop: 5,
    },
    errorText: {
        fontSize: 16,
        color: '#ff4d4d',
        fontWeight: 'bold',
    }
});