import React, { useEffect, useState } from 'react';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { createUserWithEmailAndPassword, GoogleAuthProvider, sendPasswordResetEmail, signInWithCredential, signInWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth';
import { KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StatusBar as NativeStatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { auth, isFirebaseConfigured } from './firebase';

WebBrowser.maybeCompleteAuthSession();

type AuthMode = 'signup' | 'login';
type AuthScreenProps = { onAuthenticated: (displayName?: string) => void };

const firebaseError = (error: unknown) => {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  if (code.includes('email-already-in-use')) return 'Ese correo ya tiene una cuenta. Inicia sesión.';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'El correo o la contraseña no coinciden.';
  if (code.includes('weak-password')) return 'La contraseña debe tener al menos 6 caracteres.';
  if (code.includes('invalid-email')) return 'Escribe un correo válido.';
  if (code.includes('network-request-failed')) return 'No hay conexión. Revisa tu internet e inténtalo de nuevo.';
  if (code.includes('operation-not-allowed')) return 'Activa este método de acceso en Firebase Authentication.';
  return 'No pudimos completar el acceso. Inténtalo de nuevo.';
};

export default function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? 'pending-ios-client-id',
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? 'pending-android-client-id',
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? 'pending-web-client-id',
  }, { scheme: 'mi-cualto' });

  useEffect(() => {
    const finishGoogleSignIn = async () => {
      if (response?.type !== 'success' || !auth) return;
      const idToken = response.authentication?.idToken ?? response.params?.id_token;
      if (!idToken) { setError('Google no devolvió el token de acceso. Revisa la configuración OAuth.'); return; }
      setBusy(true); setError('');
      try {
        await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
        onAuthenticated(auth.currentUser?.displayName ?? undefined);
      } catch (reason) { setError(firebaseError(reason)); }
      finally { setBusy(false); }
    };
    void finishGoogleSignIn();
  }, [response]);

  const submitEmail = async () => {
    if (!auth) { setError('Primero conecta el proyecto Firebase de Mi Cualto\'.'); return; }
    const cleanEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) { setError('Escribe un correo válido.'); return; }
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres.'); return; }
    if (mode === 'signup' && !name.trim()) { setError('¿Cómo te llamamos? Escribe tu nombre.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      if (mode === 'signup') {
        const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(credential.user, { displayName: name.trim() });
        onAuthenticated(name.trim());
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        onAuthenticated(auth.currentUser?.displayName ?? undefined);
      }
    } catch (reason) { setError(firebaseError(reason)); }
    finally { setBusy(false); }
  };

  const continueWithGoogle = async () => {
    if (!auth) { setError('Primero conecta el proyecto Firebase de Mi Cualto\'.'); return; }
    setError(''); setMessage('');
    try {
      if (Platform.OS === 'web') {
        setBusy(true);
        await signInWithPopup(auth, new GoogleAuthProvider());
        onAuthenticated(auth.currentUser?.displayName ?? undefined);
        setBusy(false);
      } else if (request) {
        if (!process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID && !process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID) {
          setError('Faltan las credenciales de Google OAuth para esta app.');
          return;
        }
        await promptAsync();
      } else {
        setError('Faltan las credenciales de Google OAuth para esta app.');
      }
    } catch (reason) { setBusy(false); setError(firebaseError(reason)); }
  };

  const resetPassword = async () => {
    if (!auth) { setError('Primero conecta el proyecto Firebase de Mi Cualto\'.'); return; }
    if (!email.trim()) { setError('Escribe tu correo para enviarte el enlace.'); return; }
    setBusy(true); setError(''); setMessage('');
    try { await sendPasswordResetEmail(auth, email.trim().toLowerCase()); setMessage('Te enviamos un enlace para cambiar tu contraseña.'); }
    catch (reason) { setError(firebaseError(reason)); }
    finally { setBusy(false); }
  };

  return <SafeAreaView style={styles.safe}><KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><View style={styles.brandMark}><Text style={styles.brand}>MI CUALTO&apos;</Text><Text style={styles.tagline}>Tu dinero, más claro.</Text></View><View style={styles.card}><Text style={styles.title}>{mode === 'signup' ? 'Empieza tu cuenta' : 'Qué bueno verte'}</Text><Text style={styles.subtitle}>{mode === 'signup' ? 'Guarda tus cuentas y movimientos para tenerlos contigo.' : 'Entra para ver tus cuentas y movimientos.'}</Text>
    <Pressable disabled={busy} onPress={continueWithGoogle} style={({ pressed }) => [styles.googleButton, pressed && styles.pressed]}><Text style={styles.googleMark}>G</Text><Text style={styles.googleText}>Continuar con Google</Text></Pressable>
    <View style={styles.divider}><View style={styles.rule} /><Text style={styles.or}>o con tu correo</Text><View style={styles.rule} /></View>
    {mode === 'signup' && <><Text style={styles.label}>NOMBRE</Text><TextInput value={name} onChangeText={setName} placeholder="Tu nombre" placeholderTextColor="#89948C" autoCapitalize="words" style={styles.input} /></>}
    <Text style={styles.label}>CORREO</Text><TextInput value={email} onChangeText={setEmail} placeholder="tu@correo.com" placeholderTextColor="#89948C" keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={styles.input} />
    <Text style={styles.label}>CONTRASEÑA</Text><TextInput value={password} onChangeText={setPassword} placeholder="Al menos 6 caracteres" placeholderTextColor="#89948C" secureTextEntry autoCapitalize="none" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} style={styles.input} onSubmitEditing={submitEmail} />
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{!!message && <Text style={styles.message}>{message}</Text>}
    <Pressable disabled={busy} onPress={submitEmail} style={({ pressed }) => [styles.primaryButton, (pressed || busy) && styles.pressed]}><Text style={styles.primaryText}>{busy ? 'Un momento…' : mode === 'signup' ? 'Crear cuenta' : 'Iniciar sesión'}</Text></Pressable>
    {mode === 'login' && <Pressable onPress={resetPassword} style={styles.textButton}><Text style={styles.link}>Olvidé mi contraseña</Text></Pressable>}
    <View style={styles.switchRow}><Text style={styles.switchText}>{mode === 'signup' ? '¿Ya tienes cuenta?' : '¿Todavía no tienes cuenta?'}</Text><Pressable onPress={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); setMessage(''); }}><Text style={styles.link}> {mode === 'signup' ? 'Inicia sesión' : 'Regístrate'}</Text></Pressable></View>
    {!isFirebaseConfigured && <Text style={styles.setupHint}>Falta conectar Firebase para habilitar el registro.</Text>}
    </View><Text style={styles.privacy}>Tus datos financieros serán privados y estarán ligados a esta cuenta.</Text></ScrollView></KeyboardAvoidingView></SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#F6F6F0', paddingTop: Platform.OS === 'android' ? (NativeStatusBar.currentHeight ?? 24) : 0 }, fill: { flex: 1 }, content: { flexGrow: 1, padding: 24, justifyContent: 'center' }, brandMark: { marginBottom: 28 }, brand: { color: '#17251E', fontSize: 18, fontWeight: '900', letterSpacing: 1.6 }, tagline: { color: '#7A857F', fontSize: 13, marginTop: 4 }, card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 22 }, title: { color: '#17251E', fontSize: 25, fontWeight: '800' }, subtitle: { color: '#7A857F', fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 22 }, googleButton: { height: 49, borderRadius: 14, borderWidth: 1, borderColor: '#DDE2DA', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 }, googleMark: { color: '#4285F4', fontWeight: '900', fontSize: 18 }, googleText: { color: '#17251E', fontWeight: '700', fontSize: 13 }, pressed: { opacity: 0.75 }, divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 18 }, rule: { height: 1, backgroundColor: '#E7E9E2', flex: 1 }, or: { color: '#7A857F', fontSize: 11 }, label: { color: '#7A857F', fontSize: 9, letterSpacing: 1.2, fontWeight: '800', marginBottom: 6, marginTop: 4 }, input: { height: 48, borderRadius: 13, borderWidth: 1, borderColor: '#E7E9E2', backgroundColor: '#FCFCF9', paddingHorizontal: 13, color: '#17251E', fontSize: 13, marginBottom: 13 }, error: { color: '#C34F3C', fontSize: 12, lineHeight: 18, marginBottom: 10 }, message: { color: '#1F6A4A', fontSize: 12, marginBottom: 10 }, primaryButton: { height: 50, borderRadius: 15, backgroundColor: '#1F6A4A', justifyContent: 'center', alignItems: 'center', marginTop: 2 }, primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 }, textButton: { alignSelf: 'center', paddingTop: 14 }, link: { color: '#1F6A4A', fontWeight: '800', fontSize: 12 }, switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 19 }, switchText: { color: '#7A857F', fontSize: 11 }, setupHint: { color: '#B27426', fontSize: 11, textAlign: 'center', marginTop: 16 }, privacy: { color: '#7A857F', fontSize: 11, textAlign: 'center', lineHeight: 17, marginTop: 18, paddingHorizontal: 14 } });
