import React, { createContext, useState, useEffect } from 'react'; 
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../config/firebase'; 
import { Alert } from 'react-native';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => { 
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // useEffect para escuchar los cambios de estado de autenticación de Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Función de registro de nuevo usuario
  const signup = async (email, password) => {
    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      Alert.alert("Éxito", "¡Cuenta creada y sesión iniciada!");
    } catch (e) {
      console.error("Error de registro:", e.message);
      Alert.alert("Error de Registro", e.message);
    } finally {
      setLoading(false);
    }
  };

  // Función de inicio de sesión
  const login = async (email, password) => {
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      Alert.alert("Bienvenido", "¡Sesión iniciada correctamente!");
    } catch (e) {
      console.error("Error de login:", e.message);
      Alert.alert("Error de Login", e.message);
    } finally {
      setLoading(false);
    }
  };

  // Función de cierre de sesión
  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Error de logout:", e.message);
      Alert.alert("Error", "No se pudo cerrar la sesión.");
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signup, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};