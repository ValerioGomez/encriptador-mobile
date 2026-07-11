# Encriptador 🔐📱

> **Evaluación Final de la Maestría en Ciberseguridad**  
> **Curso:** Criptografía, protección de datos y privacidad  
> **Universidad:** Universidad Autónoma del Perú - Escuela de Posgrado

---

## 📥 Descarga del APK Oficial (Android)
Para evaluar y probar la aplicación en tu dispositivo móvil Android de forma directa y sin ocupar espacio en el repositorio de entrega, puedes descargar el instalador ejecutable desde el servidor seguro de Expo:

👉 **[DESCARGAR APK DE PRODUCCIÓN (EAS)](https://expo.dev/artifacts/eas/6hP4dLpB1rdK_0x9TESnd6HtGbijS6KJcdnTdvg8aPk.apk)**

*(Nota: Al compilar un nuevo build con EAS, puedes actualizar este link con la nueva URL que te provea la terminal al finalizar).*

---

## 📖 Descripción del Proyecto

**Encriptador** es una aplicación móvil nativa desarrollada con **React Native** y **Expo** que implementa el algoritmo criptográfico híbrido **DLE (Diseño Lógico-Entre-Bloques)** basado en el modelo del archivo `ALGORITMO COMPLETO.XLS`.

La herramienta permite cifrar y descifrar mensajes de cualquier longitud dividiendo el texto en bloques de 25 caracteres. Cada bloque se procesa mediante tres metodologías criptográficas consecutivas:

1. **Riel (Transposición 9x9):** Cifrado por transposición en matriz bidimensional utilizando permutación por claves.
2. **Bi-Base (Sustitución 6x6):** Sustitución de caracteres basada en coordenadas de una matriz alfanumérica y alfabetos de sustitución confidenciales.
3. **Tri-Base (Trigrama 7x7):** Cifrado avanzado con coordenadas triples, estructurado sobre alfabetos base y matrices de caracteres especiales.

---

## 👥 Equipo de Desarrollo (Créditos)

Todos los desarrolladores de esta solución son ingenieros de la Maestría en Ciberseguridad de la **Universidad Autónoma del Perú**:

- 👨‍💼 **Ing. Elmer Valerio Gomez Alcos** — _Líder de Proyecto & Director de Criptografía_
  - 🔗 [LinkedIn Profile](https://www.linkedin.com/in/elmer-valerio-gomez-alcos-8b74b7173/)
  - 📱 WhatsApp: [+51 931 537 331](https://wa.me/51931537331)
- 💻 **Ing. Berzeo Pompilla Yepez** — _Ingeniero de Desarrollo & Especialista en Criptografía_
  - 🔗 [LinkedIn Profile](https://www.linkedin.com/in/berzeo-pompilla-yepez-166270226/)
  - 📱 WhatsApp: [+51 992 416 513](https://wa.me/51992416513)
- 💻 **Ing. Mauro Serrano Quispe** — _Ingeniero de Desarrollo & Especialista en Seguridad de Datos_
  - 🔗 [LinkedIn Profile](https://www.linkedin.com/in/mauro-serrano-quispe-4aa262374/)
  - 📱 WhatsApp: [+51 937 358 319](https://wa.me/51937358319)

---

## 🚀 Guía de Reproducción Local

### Requisitos Previos

- **Node.js** (v18 o superior recomendado)
- **npm** o **yarn**
- **Expo Go** en tu dispositivo móvil para pruebas rápidas (disponible en Play Store y App Store)

### 1. Clonar el repositorio e Instalar dependencias

```bash
# Instalar los paquetes y dependencias del proyecto
npm install
```

### 2. Iniciar el Servidor de Desarrollo

```bash
# Iniciar el bundler de Metro
npx expo start
```

- **Escanear el código QR** con la app de **Expo Go** (Android) o la cámara de fotos (iOS) para ejecutar la app de inmediato en tu celular.

---

## 🐳 Reproducción con Docker

Para facilitar la reproducibilidad en cualquier sistema operativo sin instalar dependencias locales de Node.js, puedes empaquetar y ejecutar la app en un contenedor de Docker.

### 1. Construir la imagen del contenedor

```bash
docker build -t encriptador-app .
```

### 2. Ejecutar el contenedor

Exponemos el puerto de Metro (`8081`) para conectarnos de forma local:

```bash
docker run -p 8081:8081 encriptador-app
```

---

## 📦 Generación del APK (Android)

He creado una carpeta llamada **`/apk`** en la raíz de este proyecto para que almacenes allí tu archivo APK terminado de producción.

### Opción A: Compilación en la Nube con EAS (Recomendado)

EAS compila de forma remota en servidores de Expo. Ya hemos configurado `eas.json` para que genere un APK liviano standalone (25MB - 35MB).

1.  Instalar la herramienta de línea de comandos de EAS:
    ```bash
    npm install -g eas-cli
    ```
2.  Iniciar sesión en Expo:
    ```bash
    eas login
    ```
3.  Lanzar la compilación del APK:
    ```bash
    npx eas-cli@latest build --platform android --profile production
    ```
4.  *Al finalizar, descarga el APK resultante desde el link provisto y guárdalo en la carpeta:*  
    [**`app/apk/`**](file:///C:/Users/vales/Documents/AUTONOMA/TERCER%20SEMESTRE/1.%20Criptograf%C3%ADa,%20protecci%C3%B3n%20de%20datos%20y%20privacidad/EVALUACION%20FINAL/app/apk)

### Opción B: Compilación Local (Requiere Android Studio y Java JDK)

1.  Generar la estructura nativa `/android`:
    ```bash
    npx expo prebuild --platform android --clean
    ```
2.  Abrir la carpeta `/android` en **Android Studio**.
3.  En la barra de menú superior de Android Studio, haz clic en:  
    `Build` ➜ `Build Bundle(s) / APK(s)` ➜ `Build APK(s)`
4.  Mueve el APK generado de la ruta de compilación local al directorio definitivo de almacenamiento:
    *   Origen: `android/app/build/outputs/apk/release/app-release.apk`
    *   Destino: [**`app/apk/`**](file:///C:/Users/vales/Documents/AUTONOMA/TERCER%20SEMESTRE/1.%20Criptograf%C3%ADa,%20protecci%C3%B3n%20de%20datos%20y%20privacidad/EVALUACION%20FINAL/app/apk) (Nómbralo como `encriptador-final.apk` o similar)

---

## 🛡️ Funcionalidades Especiales Implementadas

- **Soporte de Cadenas Largas:** Cifrado automático por bucle de bloques de 25 caracteres y remoción del padding `X` al descifrar para devolver el mensaje exacto.
- **Privacidad Visual (Botón Ojo):** Opción de enmascaramiento con un solo toque (`•`) para matrices Bi-Base, Tri-Base y Alfabetos de Sustitución para evitar homógrafos en pantalla.
- **Historial de Claves Persistente:** Bitácora local mediante `AsyncStorage` de los cambios en las claves de transposición y trama con registro de fecha y hora.
- **Simulador de Chat Bluetooth:** Transmisión de extremo a extremo cifrada simulando paquetes reales de conexión RFCOMM de Bluetooth.
- **Sincronización QR:** Generación y escaneo de códigos QR para compartir configuraciones de claves criptográficas entre dispositivos en tiempo real.
