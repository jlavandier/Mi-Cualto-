# Mi Cualto'

App sencilla de presupuesto personal para Android, iOS y navegador, hecha con Expo y React Native.

## Funciones
- Resumen mensual de ingresos, gastos y saldo disponible frente al límite.
- Registro de ingresos y gastos con categoría y descripción.
- Historial mensual; mantén pulsado un movimiento para eliminarlo.
- Presupuesto mensual independiente para DOP y USD.
- Cuentas bancarias y tarjetas de crédito de BHD, Popular, Lafise u otros bancos.
- Balance inicial por cuenta; los gastos asociados lo reducen y los ingresos lo aumentan. En tarjetas, el balance inicial es el crédito disponible.
- Movimientos, presupuesto y cuentas separados por moneda. Cambiar DOP/USD muestra el registro de esa moneda; no convierte ni mezcla importes.
- Perfil local con nombre editable y selector de moneda.
- En Android/iOS, bloqueo al abrir mediante PIN de 4 a 6 dígitos, con opción de huella o reconocimiento facial cuando el dispositivo lo admite.
- El PIN se guarda en el almacenamiento seguro del dispositivo. Los datos de perfil se sincronizan con Firebase.

La seguridad por PIN/biometría no está disponible en navegador. Los datos antiguos que no tenían moneda se asignan a DOP durante la migración.

## Requisitos
- Node.js 22.13 o superior (requerido por Expo SDK 58).
- Expo Go si vas a probar desde un teléfono.

## Probar en el navegador

Desde PowerShell, en esta carpeta:

```powershell
nvm use 22.13.1
npm run web
```

Abre `http://localhost:8081` en el navegador. Presiona `Ctrl+C` en PowerShell para detener el servidor.

## Probar en un teléfono

```bash
npx expo start
```

Escanea el QR con Expo Go en Android o iOS. Face ID no se puede probar desde Expo Go; se necesita un development build de iOS. Desde Windows puedes desarrollar y probar con Expo Go; para compilar una app iOS nativa se requiere macOS. Android nativo requiere Android Studio y el Android SDK.


## Firebase y cuentas de usuario

La app ofrece registro e inicio de sesion con correo y contrasena, y acceso con Google. Tras iniciar sesion, movimientos, cuentas, presupuestos, moneda y nombre se sincronizan en Cloud Firestore bajo el UID de esa cuenta. El primer usuario que inicie sesion en una instalacion importa los datos locales existentes; los siguientes usuarios no heredan datos de otra cuenta. El PIN y la biometria se quedan en el dispositivo.

Para enlazar el proyecto:

1. En [Firebase Console](https://console.firebase.google.com/), crea un proyecto para Mi Cualto' y registra una aplicacion web para obtener su configuracion.
2. En Authentication > Sign-in method, habilita **Email/Password** y **Google**.
3. Crea una base de datos Cloud Firestore y publica las reglas del archivo `firestore.rules`. Las reglas permiten que cada usuario acceda unicamente a `users/{su-uid}/private/appData`.
4. Copia `.env.example` a `.env` y completa los campos `EXPO_PUBLIC_FIREBASE_*` con la configuracion de la aplicacion web.
5. Para Google en Android/iOS, crea los clientes OAuth correspondientes al paquete `com.micualto.app` y al identificador iOS `com.micualto.app`; coloca los client IDs en `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` y `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. Para web, usa `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
6. Reinicia Expo despues de crear o cambiar `.env`.

La configuracion Firebase de cliente y los OAuth client IDs no son claves de servidor. Nunca anadas al proyecto ni a la app un JSON de cuenta de servicio o una clave privada de Firebase Admin.
