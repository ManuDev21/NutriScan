import React, { useContext, useRef, useEffect, useState } from 'react';
import { 
    View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, 
    Easing, Vibration, Modal // Importar Modal para la ventana emergente
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import { AuthContext } from '../context/AuthContext'; 

// =======================================================
// LÓGICA DE SUGERENCIAS Y DATOS
// =======================================================

// Función para obtener contenido dinámico basado en el ánimo
const getSuggestions = (mood) => {
    switch (mood) {
        case 'Feliz':
            return {
                color: '#05c46b',
                phrase: '¡Tu energía positiva es contagiosa! Manten el ritmo.',
                activities: [
                    'Física: Realiza 30 minutos de tu ejercicio favorito (¡máximo rendimiento!).',
                    'Mental: Escribe 3 cosas por las que estás agradecido.',
                    'Psicológica: Llama a un ser querido y comparte tu buen ánimo.'
                ]
            };
        case 'Energía':
            return {
                color: '#3b82f6',
                phrase: '¡Excelente combustible! Canaliza esta energía de forma productiva.',
                activities: [
                    'Física: Inicia una nueva rutina de entrenamiento o aumenta la intensidad.',
                    'Mental: Enfócate en la tarea más difícil de tu lista (¡ahora es el momento!).',
                    'Psicológica: Define una meta a corto plazo y el primer paso para lograrla.'
                ]
            };
        case 'Relajado':
            return {
                color: '#10b981',
                phrase: 'Disfruta la calma. Recuerda que el descanso es parte del progreso.',
                activities: [
                    'Física: Estiramientos suaves o una caminata corta y consciente.',
                    'Mental: Lee un libro o escucha un podcast sobre un tema que te interese.',
                    'Psicológica: Dedica 10 minutos a la respiración profunda o meditación.'
                ]
            };
        case 'Cansado':
            return {
                color: '#94a3b8',
                phrase: 'Es normal sentirse así. Prioriza la recuperación y el descanso.',
                activities: [
                    'Física: Bebe un vaso de agua y toma una siesta de 20 minutos (power nap).',
                    'Mental: Evita el uso de pantallas una hora antes de dormir.',
                    'Psicológica: Sé amable contigo mismo. Recuerda que mañana será un nuevo día.'
                ]
            };
        case 'Triste':
            return {
                color: '#ff4d4d',
                phrase: 'Tómate un momento. Es importante validar y procesar tus sentimientos.',
                activities: [
                    'Física: Sal a tomar el sol por 15 minutos (vitamina D y ánimo).',
                    'Mental: Escucha música que te levante el espíritu, aunque no lo sientas al inicio.',
                    'Psicológica: Escribe en un diario lo que sientes sin juzgarte.'
                ]
            };
        default:
            return {
                color: '#64748b',
                phrase: 'Selecciona un ánimo para ver sugerencias específicas para ti.',
                activities: []
            };
    }
};

// =======================================================
// NUEVO COMPONENTE: MODAL DE SUGERENCIAS
// =======================================================

const MoodSuggestionModal = ({ mood, isVisible, onClose }) => {
    const suggestions = getSuggestions(mood);

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={isVisible}
            onRequestClose={onClose}
        >
            <View style={modalStyles.centeredView}>
                <View style={[modalStyles.modalView, { borderColor: suggestions.color }]}>
                    <TouchableOpacity style={modalStyles.closeButton} onPress={onClose}>
                        <Ionicons name="close-circle-outline" size={30} color="#94a3b8" />
                    </TouchableOpacity>

                    <Text style={[modalStyles.modalTitle, { color: suggestions.color }]}>
                         Sentimiento: {mood}
                    </Text>
                    <Text style={modalStyles.modalPhrase}>{suggestions.phrase}</Text>

                    <Text style={modalStyles.sectionHeader}> Sugerencias de Bienestar:</Text>
                    
                    {suggestions.activities.map((activity, index) => (
                        <View key={index} style={modalStyles.activityItem}>
                            <Ionicons name="chevron-forward-circle" size={18} color={suggestions.color} style={{marginRight: 8}} />
                            <Text style={modalStyles.activityText}>{activity}</Text>
                        </View>
                    ))}

                    <Button 
                        title="¡Lo haré!" 
                        onPress={onClose} 
                        style={{marginTop: 20, backgroundColor: suggestions.color}}
                    />
                </View>
            </View>
        </Modal>
    );
};


// =======================================================
// COMPONENTES EXISTENTES (Modificados)
// =======================================================

// 1. Componente individual del estado de ánimo (MoodTrackerItem)
const MoodTrackerItem = ({ mood, icon, color, isSelected, onPress }) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePressIn = () => {
        Vibration.vibrate(10); // Feedback táctil
        Animated.spring(scaleAnim, {
            toValue: 0.85,
            friction: 5,
            tension: 80,
            useNativeDriver: true,
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 3,
            tension: 40,
            useNativeDriver: true,
        }).start(() => onPress(mood));
    };

    return (
        <TouchableOpacity
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            activeOpacity={1}
            style={moodStyles.itemContainer}
        >
            <Animated.View style={[
                moodStyles.moodIconCircle,
                { 
                    backgroundColor: isSelected ? color : `${color}30`,
                    borderColor: isSelected ? color : 'transparent',
                    transform: [{ scale: scaleAnim }],
                    elevation: isSelected ? 8 : 2,
                    shadowOpacity: isSelected ? 0.5 : 0.1,
                    shadowColor: color,
                }
            ]}>
                <Ionicons 
                    name={icon} 
                    size={36} 
                    color={isSelected ? 'white' : color} 
                />
            </Animated.View>
            <Text style={[moodStyles.moodLabel, { color: isSelected ? color : '#64748b' }]}>
                {mood}
            </Text>
        </TouchableOpacity>
    );
};

// 2. Sección completa del Rastreador de Ánimo (MoodTracker)
const MoodTracker = () => {
    const [currentMood, setCurrentMood] = useState(null);
    const [isModalVisible, setIsModalVisible] = useState(false); // Estado para el Modal

    const moods = [
        { mood: 'Feliz', icon: 'happy', color: '#05c46b' }, // Verde
        { mood: 'Energía', icon: 'flash', color: '#3b82f6' }, // Azul
        { mood: 'Relajado', icon: 'leaf', color: '#10b981' }, // Teal
        { mood: 'Cansado', icon: 'cloudy-night', color: '#94a3b8' }, // Gris
        { mood: 'Triste', icon: 'sad', color: '#ff4d4d' }, // Rojo
    ];

    const handleSelectMood = (mood) => {
        setCurrentMood(mood);
        setIsModalVisible(true); // Abrir el modal al seleccionar
    };

    const handleCloseModal = () => {
        setIsModalVisible(false);
    };

    return (
        <View style={moodStyles.container}>
            <Text style={moodStyles.title}>¿Cómo te sientes hoy?</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={moodStyles.scrollContent}>
                {moods.map((m, index) => (
                    <MoodTrackerItem
                        key={m.mood}
                        mood={m.mood}
                        icon={m.icon}
                        color={m.color}
                        isSelected={currentMood === m.mood}
                        onPress={handleSelectMood}
                    />
                ))}
            </ScrollView>
            {currentMood && (
                <Text style={moodStyles.selectedText}>
                    ¡Excelente! Registraste: <Text style={{ fontWeight: 'bold' }}>{currentMood}</Text>
                </Text>
            )}
            
            {/* Renderizar el Modal si hay un ánimo seleccionado */}
            {currentMood && (
                <MoodSuggestionModal
                    mood={currentMood}
                    isVisible={isModalVisible}
                    onClose={handleCloseModal}
                />
            )}
        </View>
    );
};

// 3. Botón de Cierre de Sesión con efecto de pulso (PulsingLogoutButton)
const PulsingLogoutButton = ({ onPress }) => {
    const pulseAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Crea un loop de animación de pulso infinito
        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 1500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 0,
                    duration: 1500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );
        pulseLoop.start();
        return () => pulseLoop.stop();
    }, []);

    // Interpolación para el efecto de escala (1.0 a 1.05)
    const scale = pulseAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.05]
    });

    // Interpolación para la sombra (de baja a alta opacidad)
    const shadowOpacity = pulseAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.5, 0.9]
    });

    return (
        <Animated.View 
            // Aplica las transformaciones de escala y sombra animada
            style={{ 
                transform: [{ scale }], 
                shadowOpacity: shadowOpacity, 
                shadowColor: '#ff4d4d',
                // Asegura que la sombra se vea con elevation
                elevation: 10 
            }}
        >
            <Button 
                title="Cerrar Sesión" 
                onPress={onPress} 
                iconName="log-out-outline" 
                style={styles.logoutButton}
            />
        </Animated.View>
    );
};

// =======================================================
// COMPONENTE PRINCIPAL (HomeScreen)
// =======================================================

export default function HomeScreen() {
    const navigation = useNavigation();
    const { user, logout } = useContext(AuthContext); 
    const opacityAnim = useRef(new Animated.Value(0)).current;

    // Animación de entrada de la pantalla
    useEffect(() => {
        Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
        }).start();
    }, [opacityAnim]);

    // Componente de tarjeta de métrica con animación de escala (DEL CÓDIGO ORIGINAL DEL USUARIO)
    const MetricCard = ({ title, value, unit, icon, color, delay }) => {
        const scale = useRef(new Animated.Value(0)).current;
        
        useEffect(() => {
            Animated.timing(scale, {
                toValue: 1,
                duration: 500,
                delay: delay,
                useNativeDriver: true,
            }).start();
        }, []);

        return (
            <Animated.View style={[styles.metricCard, { borderColor: color, transform: [{ scale }] }]}>
                <Ionicons name={icon} size={28} color={color} />
                <Text style={styles.metricValue}>{value}</Text>
                <Text style={styles.metricTitle}>{title}</Text>
                <Text style={styles.metricUnit}>{unit}</Text>
            </Animated.View>
        );
    };

    // Componente de fila de acción (DEL CÓDIGO ORIGINAL DEL USUARIO)
    const ActionRow = ({ title, subtitle, icon, onPress, color }) => (
        <TouchableOpacity style={[styles.actionRow, { borderColor: color }]} onPress={onPress} activeOpacity={0.8}>
            <View style={[styles.rowIconContainer, { backgroundColor: `${color}15` }]}>
                <Ionicons name={icon} size={24} color={color} />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{title}</Text>
                <Text style={styles.rowSubtitle}>{subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>
    );

    const displayName = user?.email || 'Invitado';

    return (
        <ScrollView style={styles.container}>
            <Animated.View style={{ opacity: opacityAnim }}>
                
                {/* Encabezado */}
                <Text style={styles.headerTitle}>¡Hola, {displayName.split('@')[0]}!</Text>
                <Text style={styles.headerSubtitle}>Tu salud es la prioridad hoy.</Text>
                
                {/* Tarjetas de Métricas Animadas (CÓDIGO ORIGINAL) */}
                <View style={styles.metricsGrid}>
                    <MetricCard title="Meta Calórica" value="1500" unit="/ 2200 kcal" icon="flame" color="#ff4d4d" delay={100} />
                    <MetricCard title="Agua Restante" value="1.5" unit="/ 2.0 L" icon="water" color="#3b82f6" delay={200} />
                    <MetricCard title="Proteínas Cons." value="65" unit="/ 80 g" icon="barbell" color="#05c46b" delay={300} />
                </View>

                {/* NUEVA SECCIÓN: Rastreador de Ánimo */}
                <MoodTracker />

                {/* Acciones Principales */}
                <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
                <Button 
                    title="Escanear Alimento con Cámara" 
                    iconName="scan-circle"
                    onPress={() => navigation.navigate('Scanner')} 
                    style={styles.actionButton}
                />
                
                {/* Navegación y Utilidades */}
                <Text style={styles.sectionTitle}>Explorar y Herramientas</Text>
                <ActionRow 
                    title="Calcular mi IMC" 
                    subtitle="Mide tu índice de masa corporal y salud" 
                    icon="calculator" 
                    color="#f97316"
                    onPress={() => navigation.navigate('IMC')} 
                />
                <ActionRow 
                    title="Recetas Inspiradoras" 
                    subtitle="Encuentra ideas saludables y deliciosas" 
                    icon="restaurant" 
                    color="#05c46b"
                    onPress={() => navigation.navigate('Recetas')} 
                />
                
                {/* Botón de Cierre de Sesión Animado */}
                <View style={{ marginBottom: 130, marginTop: 20 }}>
                    <PulsingLogoutButton onPress={logout} />
                </View>

            </Animated.View>
        </ScrollView>
    );
}

// =======================================================
// ESTILOS DE PANTALLA (Conservados del original)
// =======================================================

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc', padding: 20 },
    headerTitle: { fontSize: 32, fontWeight: '900', color: '#1e293b', marginBottom: 5 },
    headerSubtitle: { fontSize: 16, color: '#64748b', marginBottom: 30 },
    metricsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
    metricCard: { 
        width: '31%', 
        backgroundColor: 'white', 
        borderRadius: 16, 
        padding: 15, 
        borderLeftWidth: 5, // Borde izquierdo dinámico
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
    },
    metricValue: { fontSize: 24, fontWeight: 'bold', color: '#1e293b', marginTop: 5 },
    metricTitle: { fontSize: 12, color: '#64748b', marginTop: 5 },
    metricUnit: { fontSize: 10, color: '#94a3b8' },
    sectionTitle: { fontSize: 20, fontWeight: '800', color: '#1e293b', marginTop: 20, marginBottom: 15 },
    actionRow: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        backgroundColor: 'white', 
        padding: 18, 
        borderRadius: 15, 
        marginBottom: 10,
        borderLeftWidth: 6,
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    rowIconContainer: { 
        padding: 10, 
        borderRadius: 10, 
        marginRight: 15 
    },
    rowTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
    rowSubtitle: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
    logoutButton: {
        // Estilos base para el PulsingLogoutButton
        backgroundColor: '#ff4d4d',
        shadowColor: '#ff4d4d',
    }
});

// =======================================================
// ESTILOS DEL MOOD TRACKER
// =======================================================
const moodStyles = StyleSheet.create({
    container: {
        backgroundColor: 'white',
        borderRadius: 20,
        paddingVertical: 15,
        marginBottom: 30,
        elevation: 5,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 5,
    },
    title: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1e293b',
        marginBottom: 15,
        paddingHorizontal: 20,
    },
    scrollContent: {
        paddingHorizontal: 5,
    },
    itemContainer: {
        alignItems: 'center',
        marginHorizontal: 8,
    },
    moodIconCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        borderWidth: 3,
    },
    moodLabel: {
        fontSize: 12,
        fontWeight: '600',
    },
    selectedText: {
        fontSize: 14,
        color: '#334155',
        textAlign: 'center',
        marginTop: 15,
        paddingHorizontal: 20,
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        paddingTop: 10,
    }
});

// =======================================================
// ESTILOS DEL MODAL
// =======================================================
const modalStyles = StyleSheet.create({
    centeredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)', // Fondo oscuro semitransparente
    },
    modalView: {
        margin: 20,
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 35,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 20,
        width: '90%',
        borderTopWidth: 8, // Borde superior para color de ánimo
    },
    closeButton: {
        position: 'absolute',
        top: 15,
        right: 15,
        zIndex: 1,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: '900',
        marginBottom: 15,
        textAlign: 'center',
    },
    modalPhrase: {
        fontSize: 16,
        color: '#334155',
        textAlign: 'center',
        marginBottom: 25,
        fontStyle: 'italic',
    },
    sectionHeader: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1e293b',
        alignSelf: 'center',
        marginTop: 10,
        marginBottom: 10,
    },
    activityItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    activityText: {
        flex: 1,
        fontSize: 14,
        color: '#475569',
        lineHeight: 20,
    }
});