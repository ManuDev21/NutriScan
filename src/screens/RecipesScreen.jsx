import React, { useEffect, useState, useRef } from 'react';
import { 
  View, Text, FlatList, Image, StyleSheet, TouchableOpacity, 
  ActivityIndicator, Animated, Modal, ScrollView, Dimensions 
} from 'react-native';
import { fetchRecipesByCategory } from '../api/services'; // Asumiendo que existe
import { Ionicons } from '@expo/vector-icons';

// URL base de la API de recetas (themealdb)
const API_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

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
// COMPONENTE: RecipeCard (Corrige el error de Hooks)
// =======================================================
const RecipeCard = ({ item, index, category, onViewRecipe }) => {
  // Los Hooks deben estar DENTRO de este componente funcional
  const cardScale = useRef(new Animated.Value(0)).current; 

  useEffect(() => {
    Animated.timing(cardScale, {
      toValue: 1,
      duration: 500,
      delay: index * 50,
      useNativeDriver: true,
    }).start();
  }, [category]); 

  return (
    <Animated.View 
      key={item.idMeal} 
      style={[styles.card, { transform: [{ scale: cardScale }] }]}
    >
      <Image 
        source={{ uri: item.strMealThumb }} 
        style={styles.cardImage}
      />
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.strMeal}</Text>
        <Text style={styles.cardTag}>#RecetaSaludable</Text>
        
        <TouchableOpacity 
          style={styles.viewRecipeButton} 
          onPress={() => onViewRecipe(item.idMeal)}
        >
          <Text style={styles.viewRecipeText}>Mostrar Receta</Text>
          <Ionicons name="arrow-forward-circle-outline" size={18} color="white" style={{marginLeft: 5}} />
        </TouchableOpacity>
        
      </View>
    </Animated.View>
  );
};

// =======================================================
// COMPONENTE: RecipeDetailModal (Ventana emergente)
// =======================================================
const RecipeDetailModal = ({ isVisible, recipeId, onClose }) => {
  const [recipeDetails, setRecipeDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(true);

  useEffect(() => {
    if (isVisible && recipeId) {
      setDetailLoading(true);
      const loadDetails = async () => {
        const details = await fetchRecipeDetails(recipeId);
        setRecipeDetails(details);
        setDetailLoading(false);
      };
      loadDetails();
    }
  }, [isVisible, recipeId]);

  const getIngredients = (details) => {
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
      const ingredient = details[`strIngredient${i}`];
      const measure = details[`strMeasure${i}`];
      if (ingredient && ingredient.trim() !== "") {
        ingredients.push(`• ${measure || ''} ${ingredient}`);
      }
    }
    return ingredients;
  };

  const windowHeight = Dimensions.get('window').height;

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { maxHeight: windowHeight * 0.9 }]}>
          
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close-circle" size={30} color="#ff4d4d" />
          </TouchableOpacity>

          {detailLoading ? (
            <View style={styles.modalLoader}>
              <ActivityIndicator size="large" color="#05c46b" />
              <Text style={{marginTop: 10, color: '#64748b'}}>Cargando receta...</Text>
            </View>
          ) : recipeDetails ? (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <Text style={styles.detailTitle}>{recipeDetails.strMeal}</Text>
              
              <Image 
                source={{ uri: recipeDetails.strMealThumb }} 
                style={styles.detailImage}
              />
              
              {/* Ingredientes */}
              <Text style={styles.sectionTitle}>Ingredientes</Text>
              {getIngredients(recipeDetails).map((ing, index) => (
                <Text key={index} style={styles.ingredientText}>
                  {ing}
                </Text>
              ))}

              {/* Instrucciones */}
              <Text style={styles.sectionTitle}>Preparación</Text>
              <Text style={styles.instructionsText}>
                {recipeDetails.strInstructions}
              </Text>
              
            </ScrollView>
          ) : (
            <View style={styles.modalLoader}>
              <Text style={styles.errorText}>No se pudieron cargar los detalles de la receta.</Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

// =======================================================
// COMPONENTE PRINCIPAL: RecipesScreen
// =======================================================

export default function RecipesScreen() {
  const [recipes, setRecipes] = useState([]);
  const [category, setCategory] = useState('Beef'); 
  const [loading, setLoading] = useState(true);
  
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedRecipeId, setSelectedRecipeId] = useState(null);

  const recipeListOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadRecipes();
  }, [category]); 

  const loadRecipes = async () => {
    Animated.timing(recipeListOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
    }).start(async () => {
        setLoading(true);
        const data = await fetchRecipesByCategory(category);
        setRecipes(data);
        setLoading(false);
        Animated.timing(recipeListOpacity, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
        }).start();
    });
  };

  // Manejadores del Modal
  const handleViewRecipe = (idMeal) => {
    setSelectedRecipeId(idMeal);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedRecipeId(null);
  };


  const categories = [
    { name: 'Carne', apiTag: 'Beef', icon: 'pizza' },
    { name: 'Pollo', apiTag: 'Chicken', icon: 'egg' },
    { name: 'Vegetariano', apiTag: 'Vegetarian', icon: 'leaf' },
    { name: 'Mariscos', apiTag: 'Seafood', icon: 'fish' },
    { name: 'Postres', apiTag: 'Dessert', icon: 'ice-cream' }
  ];

  // La función renderItem SÓLO llama al componente RecipeCard
  const renderItem = ({ item, index }) => {
    return (
      <RecipeCard 
        item={item} 
        index={index} 
        category={category} 
        onViewRecipe={handleViewRecipe}
      />
    );
  };


  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Explora Recetas Deliciosas</Text>
      
      {/* Carrusel de Categorías */}
      <View style={styles.categoryRow}>
        <FlatList
          data={categories}
          keyExtractor={item => item.apiTag} 
          horizontal
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity 
              key={item.apiTag}
              style={[styles.catButton, category === item.apiTag && styles.catButtonActive]}
              onPress={() => setCategory(item.apiTag)}
              activeOpacity={0.8}
            >
              <Ionicons 
                name={item.icon} 
                size={18} 
                color={category === item.apiTag ? 'white' : '#1e293b'} 
                style={{marginRight: 5}}
              />
              <Text style={[styles.catText, category === item.apiTag && {color: 'white'}]}>{item.name}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Lista de Recetas Animada */}
      {loading ? (
        <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#05c46b" />
            <Text style={{marginTop: 10, color: '#64748b', fontWeight: 'bold'}}>Buscando ideas...</Text>
        </View>
      ) : (
        <Animated.FlatList
          data={recipes}
          keyExtractor={(item) => item.idMeal}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 100 }}
          numColumns={2}
          columnWrapperStyle={styles.row}
          style={{ opacity: recipeListOpacity }}
        />
      )}

      {/* MODAL DE DETALLE DE RECETA */}
      <RecipeDetailModal
        isVisible={modalVisible}
        recipeId={selectedRecipeId}
        onClose={handleCloseModal}
      />

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingTop: 50, paddingHorizontal: 10 },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#1e293b', marginBottom: 20, paddingHorizontal: 10 },
  categoryRow: { marginBottom: 20 },
  catButton: { 
    paddingVertical: 10, 
    paddingHorizontal: 18, 
    borderRadius: 25, 
    backgroundColor: 'white', 
    marginHorizontal: 5,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    elevation: 3,
  },
  catButtonActive: { backgroundColor: '#ff4d4d', shadowColor: '#ff4d4d', shadowOpacity: 0.5, elevation: 8 }, 
  catText: { fontSize: 14, fontWeight: '700', color: '#64748b' },
  row: { justifyContent: 'space-between', marginBottom: 15, paddingHorizontal: 5 },
  card: { flex: 1, backgroundColor: 'white', borderRadius: 18, marginHorizontal: 5, overflow: 'hidden', elevation: 5, maxWidth: '48%', marginBottom: 10 },
  cardImage: { width: '100%', height: 140, resizeMode: 'cover', borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  cardContent: { padding: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#1e293b', minHeight: 40 },
  cardTag: { fontSize: 10, color: '#05c46b', marginTop: 5, fontWeight: 'bold' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: 200 },
  
  // Estilos del Botón de Receta
  viewRecipeButton: {
    marginTop: 10,
    paddingVertical: 8,
    backgroundColor: '#ff4d4d',
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    elevation: 3,
  },
  viewRecipeText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
  },

  // Estilos del Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalContent: {
    width: '90%',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    elevation: 10,
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    zIndex: 10,
  },
  modalLoader: {
    minHeight: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingTop: 10,
    paddingBottom: 40,
  },
  detailTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1e293b',
    marginBottom: 15,
  },
  detailImage: {
    width: '100%',
    height: 200,
    borderRadius: 15,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#05c46b',
    marginTop: 15,
    marginBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: '#e2e8f0',
    paddingBottom: 5,
  },
  ingredientText: {
    fontSize: 15,
    color: '#334155',
    lineHeight: 24,
  },
  instructionsText: {
    fontSize: 16,
    color: '#334155',
    lineHeight: 25,
  },
  errorText: {
    fontSize: 16,
    color: '#ff4d4d',
    fontWeight: 'bold',
  }
});