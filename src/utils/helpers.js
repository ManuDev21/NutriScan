/**
 * Calcula el Índice de Masa Corporal (IMC) y devuelve el valor y la clasificación.
 * @param {number} weight - Peso en kilogramos (kg).
 * @param {number} height - Altura en centímetros (cm).
 * @returns {{bmi: string, status: string, color: string}} - Objeto con el valor, estado y color del IMC.
 */
export const calculateBMI = (weight, height) => {
  // Convierte la altura de cm a metros
  const hMetros = parseFloat(height) / 100; 
  const w = parseFloat(weight);

  if (!hMetros || !w || hMetros <= 0 || w <= 0) {
    return { bmi: '0.0', status: 'Datos Inválidos', color: '#94a3b8' };
  }

  // Fórmula IMC: peso / (altura * altura)
  const bmi = (w / (hMetros * hMetros)).toFixed(1);
  let status = 'Normal';
  let color = '#05c46b'; // Verde vibrante

  // Clasificación del IMC (OMS)
  if (bmi < 18.5) { 
    status = 'Bajo Peso'; 
    color = '#3b82f6'; // Azul
  } else if (bmi >= 25.0 && bmi < 29.9) { 
    status = 'Sobrepeso'; 
    color = '#f97316'; // Naranja
  } else if (bmi >= 30.0) { 
    status = 'Obesidad Severa'; 
    color = '#ff4d4d'; // Rojo fuerte
  }

  return { bmi, status, color };
};