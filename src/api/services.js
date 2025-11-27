// OPEN FOOD FACTS API (Búsqueda por Código de Barras)
export const fetchProductByBarcode = async (barcode) => {
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`);
    const json = await response.json();
    
    if (json.status === 1) {
      const p = json.product;
      // Mapeo de datos relevantes del producto
      return {
        found: true,
        name: p.product_name || "Producto sin nombre",
        // Fallback de imagen en caso de que no exista
        image: p.image_front_url || 'https://placehold.co/150x150/ff4d4d/ffffff?text=Imagen+No+Disp.',
        brand: p.brands || 'Desconocida',
        nutriscore: p.nutriscore_grade ? p.nutriscore_grade.toUpperCase() : 'N/A',
        // Valores nutricionales por 100g
        calories: p.nutriments['energy-kcal_100g'] || 0,
        proteins: p.nutriments.proteins_100g || 0,
        carbs: p.nutriments.carbohydrates_100g || 0,
        fat: p.nutriments.fat_100g || 0,
        sugars: p.nutriments.sugars_100g || 0, 
        salt: p.nutriments.salt_100g || 0,
      };
    }
    return { found: false, name: "Producto No Encontrado" };
  } catch (error) {
    console.error("Error al obtener producto:", error);
    return { error: true, name: "Error de Conexión" };
  }
};

// THE MEAL DB API (Recetas)
export const fetchRecipesByCategory = async (category = 'Vegetarian') => {
  try {
    const response = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${category}`);
    const json = await response.json();
    return json.meals || [];
  } catch (error) {
    console.error("Error al obtener recetas:", error);
    return [];
  }
};