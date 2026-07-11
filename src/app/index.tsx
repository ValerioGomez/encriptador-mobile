import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Alert,
  Clipboard,
  Platform,
  ActivityIndicator,
  Dimensions,
  StatusBar,
  Image,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  withDelay,
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  FadeOutUp,
  Layout,
} from "react-native-reanimated";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Camera, CameraView } from "expo-camera";
import QRCode from "react-native-qrcode-svg";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  encryptMessage,
  decryptMessage,
  LL,
  XP,
  BIBASE_MATRIX,
  BIBASE_KEYS,
  encryptRiel,
  encryptBibase,
  encryptTribase,
  decryptRiel,
  decryptBibase,
  decryptTribase,
} from "../utils/cipher";

// ─── Color Palette ────────────────────────────────────────────────────────────
const C = {
  bg: "#F2F2F2",
  dark: "#0D0D0D",
  primary: "#F2811D",
  accent: "#A64732",
  muted: "#A69586",
  white: "#FFFFFF",
  border: "#E8E0DA",
  card: "#FFFFFF",
  tabBg: "#FFFFFF",
  inputBg: "#F7F3F0",
};

const { width: SW } = Dimensions.get("window");

// ─── Interfaces ───────────────────────────────────────────────────────────────
interface Message {
  id: string;
  sender: "ME" | "PEER";
  plain: string;
  cipher: string;
  timestamp: string;
}

interface HistoryEntry {
  id: string;
  timestamp: string;
  original: string;
  encrypted: string;
  type: "SENT" | "RECEIVED" | "MANUAL_ENCRYPT" | "MANUAL_DECRYPT";
}

interface CipherSteps {
  cleaned: string;
  bRiel: string;
  encRiel: string;
  bBibase: string;
  encBibase: string;
  bTribase: string;
  encTribase: string;
  bPadding: string;
  combined: string;
}

interface ConnectedDevice {
  name: string;
  address: string;
}

interface KeyHistoryEntry {
  id: string;
  timestamp: string;
  transKey: string;
  tramaKey: string;
}

// ─── Animated Press Button ────────────────────────────────────────────────────
function AnimatedButton({
  onPress,
  style,
  children,
}: {
  onPress: () => void;
  style?: any;
  children: React.ReactNode;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        onPressIn={() => {
          scale.value = withSpring(0.96);
        }}
        onPressOut={() => {
          scale.value = withSpring(1);
        }}
        onPress={onPress}
        style={style}
        activeOpacity={1}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Eye Toggle Button ────────────────────────────────────────────────────────
function EyeButton({
  visible,
  onToggle,
  color,
}: {
  visible: boolean;
  onToggle: () => void;
  color?: string;
}) {
  const rot = useSharedValue(0);
  const sc = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sc.value }],
    opacity: rot.value === 0 ? 1 : 0.7,
  }));
  const handlePress = () => {
    sc.value = withSequence(withSpring(0.8), withSpring(1));
    onToggle();
  };
  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        onPress={handlePress}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons
          name={visible ? "eye-outline" : "eye-off-outline"}
          size={18}
          color={color ?? C.muted}
        />
      </TouchableOpacity>
    </Animated.View>
  );
}

const valerioImg = require("../assets/valerio.jpg");
const berzeoImg = require("../assets/berzeo.png");
const mauroImg = require("../assets/mauro.png");

// ─── Tab Icon ─────────────────────────────────────────────────────────────────
const TABS = [
  { key: "cipher", label: "Cifrador", icon: "lock-closed" },
  { key: "chat", label: "Chat BT", icon: "chatbubbles" },
  { key: "qr", label: "QR Claves", icon: "qr-code" },
  { key: "history", label: "Historial", icon: "time" },
  { key: "settings", label: "Matrices", icon: "settings" },
  { key: "credits", label: "Créditos", icon: "people" },
] as const;

// ─── Main Component ───────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState<string>("cipher");

  // Cipher
  const [plainInput, setPlainInput] = useState("");
  const [cipherInput, setCipherInput] = useState("");
  const [plainOutput, setPlainOutput] = useState("");
  const [cipherOutput, setCipherOutput] = useState("");
  const [steps, setSteps] = useState<CipherSteps | null>(null);

  // Chat
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [btStatus, setBtStatus] = useState("DISCONNECTED");
  const [connectedDevice, setConnectedDevice] =
    useState<ConnectedDevice | null>(null);

  // QR
  const [qrValue, setQrValue] = useState("");
  const [cameraPermission, setCameraPermission] = useState<boolean | null>(
    null,
  );
  const [scanned, setScanned] = useState(false);
  const [scanMode, setScanMode] = useState(false);

  // History & Config
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [transKey, setTransKey] = useState("5248967");
  const [tramaKey, setTramaKey] = useState("5864237");

  // Visibility toggles (ojito)
  const [showCipherOut, setShowCipherOut] = useState(true);
  const [showPlainOut, setShowPlainOut] = useState(true);
  const [showQrKeys, setShowQrKeys] = useState(false);
  const [showConfigKeys, setShowConfigKeys] = useState(false);
  const [showMatrix, setShowMatrix] = useState(false);
  const [showAlphabets, setShowAlphabets] = useState(false);

  // Key History
  const [keyHistory, setKeyHistory] = useState<KeyHistoryEntry[]>([]);

  // Animaciones de guardado y reacciones
  const saveCardScale = useSharedValue(1);
  const saveCardTranslateX = useSharedValue(0);

  const saveCardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: saveCardScale.value },
      { translateX: saveCardTranslateX.value },
    ],
  }));

  const triggerCancelShake = () => {
    saveCardTranslateX.value = withSequence(
      withTiming(-12, { duration: 60 }),
      withTiming(12, { duration: 60 }),
      withTiming(-8, { duration: 60 }),
      withTiming(8, { duration: 60 }),
      withTiming(-4, { duration: 60 }),
      withTiming(4, { duration: 60 }),
      withTiming(0, { duration: 60 }),
    );
  };

  // ── Custom Modal States ──────────────────────────────────────────────────────
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalType, setModalType] = useState<"alert" | "confirm">("alert");
  const [modalConfirmAction, setModalConfirmAction] = useState<() => void>(
    () => {},
  );
  const [modalCancelAction, setModalCancelAction] = useState<() => void>(
    () => {},
  );

  // ── Custom Toast States ──────────────────────────────────────────────────────
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error" | "info">(
    "success",
  );

  // Auto-dismiss toast
  useEffect(() => {
    if (toastVisible) {
      const timer = setTimeout(() => {
        setToastVisible(false);
      }, 2800);
      return () => clearTimeout(timer);
    }
  }, [toastVisible]);

  // Helpers
  const triggerModal = (
    title: string,
    message: string,
    type: "alert" | "confirm" = "alert",
    onConfirm?: () => void,
    onCancel?: () => void,
  ) => {
    setModalTitle(title);
    setModalMessage(message);
    setModalType(type);
    setModalConfirmAction(() => () => {
      setModalVisible(false);
      if (onConfirm) onConfirm();
    });
    setModalCancelAction(() => () => {
      setModalVisible(false);
      if (onCancel) onCancel();
    });
    setModalVisible(true);
  };

  const triggerToast = (
    message: string,
    type: "success" | "error" | "info" = "success",
  ) => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
  };

  useEffect(() => {
    loadHistory();
    loadKeys();
    updateQRValue();
  }, []);

  const loadHistory = async () => {
    try {
      const stored = await AsyncStorage.getItem("chat_history");
      if (stored) setHistory(JSON.parse(stored));
    } catch (e) {
      /* silent */
    }
  };

  const saveToHistory = async (
    original: string,
    encrypted: string,
    type: HistoryEntry["type"],
  ) => {
    try {
      const newEntry: HistoryEntry = {
        id: String(Date.now()),
        timestamp: new Date().toLocaleTimeString(),
        original,
        encrypted,
        type,
      };
      const updated = [newEntry, ...history];
      setHistory(updated);
      await AsyncStorage.setItem("chat_history", JSON.stringify(updated));
    } catch (e) {
      /* silent */
    }
  };

  const clearHistory = async () => {
    setHistory([]);
    await AsyncStorage.removeItem("chat_history");
    triggerToast("Historial eliminado con éxito", "success");
  };

  const loadKeys = async () => {
    try {
      const trans = await AsyncStorage.getItem("trans_key");
      const trama = await AsyncStorage.getItem("trama_key");
      const khStr = await AsyncStorage.getItem("key_config_history");
      if (trans) setTransKey(trans);
      if (trama) setTramaKey(trama);
      if (khStr) setKeyHistory(JSON.parse(khStr));
    } catch (e) {
      /* silent */
    }
  };

  const saveKeys = async (trans: string, trama: string) => {
    triggerModal(
      "Guardar Cambios",
      "¿Desea guardar los cambios? Las claves cambiarán para el cifrado y la sincronización.",
      "confirm",
      async () => {
        // Disparar animación reactiva de escala (Guardado exitoso)
        saveCardScale.value = withSequence(
          withTiming(1.05, { duration: 120, easing: Easing.out(Easing.cubic) }),
          withSpring(1, { damping: 6, stiffness: 100 }),
        );

        setTransKey(trans);
        setTramaKey(trama);
        await AsyncStorage.setItem("trans_key", trans);
        await AsyncStorage.setItem("trama_key", trama);
        updateQRValue(trans, trama);

        // Agregar registro al historial de claves
        const newHistoryEntry: KeyHistoryEntry = {
          id: String(Date.now()),
          timestamp:
            new Date().toLocaleDateString() +
            " " +
            new Date().toLocaleTimeString().slice(0, 5),
          transKey: trans,
          tramaKey: trama,
        };
        const updatedKh = [newHistoryEntry, ...keyHistory];
        setKeyHistory(updatedKh);
        await AsyncStorage.setItem(
          "key_config_history",
          JSON.stringify(updatedKh),
        );

        // Toast secundario de éxito
        triggerToast("¡Claves guardadas y código QR actualizado!", "success");
      },
      () => {
        // Al presionar Cancelar, se dispara el Shake reactivo de la tarjeta
        triggerCancelShake();
        triggerToast("Cambios cancelados", "info");
      },
    );
  };

  const updateQRValue = (trans = transKey, trama = tramaKey) => {
    setQrValue(
      JSON.stringify({
        transKey: trans,
        tramaKey: trama,
        app: "CriptoApp_EF_Group3",
      }),
    );
  };

  // ── Encrypt ────────────────────────────────────────────────────────────────
  const handleEncrypt = () => {
    if (!plainInput.trim()) return;
    try {
      // Cifrar el mensaje completo utilizando la función que maneja múltiples bloques de 25 caracteres
      const cipher = encryptMessage(plainInput);
      setCipherOutput(cipher);

      // Extraer y procesar el primer bloque de 25 caracteres para mostrar el paso a paso
      let cleaned = plainInput.toUpperCase().replace(/[^A-ZÑ0-9]/g, "");
      while (!cleaned.length || cleaned.length % 25 !== 0) cleaned += "X";

      const firstBlock = cleaned.slice(0, 25).split("");
      const bRiel = firstBlock.slice(0, 9);
      const bBibase = firstBlock.slice(9, 16);
      const bTribase = firstBlock.slice(16, 23);
      const bPadding = firstBlock.slice(23, 25);

      const encRielArr = encryptRiel(bRiel);
      const encBibaseArr = encryptBibase(bBibase);
      const encTribaseArr = encryptTribase(bTribase);
      const firstBlockCipher = [
        ...encRielArr,
        ...encBibaseArr,
        ...encTribaseArr,
        ...bPadding,
      ].join("");

      setSteps({
        cleaned,
        bRiel: bRiel.join(""),
        encRiel: encRielArr.join(""),
        bBibase: bBibase.join(""),
        encBibase: encBibaseArr.join(""),
        bTribase: bTribase.join(""),
        encTribase: encTribaseArr.join(""),
        bPadding: bPadding.join(""),
        combined: firstBlockCipher,
      });
      saveToHistory(plainInput, cipher, "MANUAL_ENCRYPT");
    } catch {
      triggerToast("No se pudo cifrar el mensaje", "error");
    }
  };

  // ── Decrypt ────────────────────────────────────────────────────────────────
  const handleDecrypt = () => {
    if (!cipherInput.trim()) return;
    try {
      const dec = decryptMessage(cipherInput);
      if (!dec) {
        triggerModal(
          "Error de Formato",
          "El mensaje cifrado debe tener una longitud que sea múltiplo de 25 caracteres del cifrado.",
          "alert",
        );
        return;
      }
      setPlainOutput(dec);
      saveToHistory(dec, cipherInput, "MANUAL_DECRYPT");
      triggerToast("Mensaje descifrado correctamente", "success");
    } catch {
      triggerToast("No se pudo descifrar el mensaje", "error");
    }
  };

  // ── Bluetooth sim ──────────────────────────────────────────────────────────
  const startBtScan = () => {
    setBtStatus("SCANNING");
    setTimeout(() => {
      setBtStatus("CONNECTED");
      setConnectedDevice({
        name: "Galaxy_S23_Sec_BT",
        address: "5A:44:8F:96:72:3F",
      });
      triggerToast("Conectado a Galaxy S23 vía Bluetooth", "success");
    }, 2000);
  };

  const disconnectBt = () => {
    setBtStatus("DISCONNECTED");
    setConnectedDevice(null);
  };

  const sendBtMessage = () => {
    if (!chatInput || btStatus !== "CONNECTED") return;
    const plain = chatInput;
    const cipher = encryptMessage(plain);
    const newMsg: Message = {
      id: String(Date.now()),
      sender: "ME",
      plain,
      cipher,
      timestamp: new Date().toLocaleTimeString().slice(0, 5),
    };
    setChatMessages((prev) => [...prev, newMsg]);
    setChatInput("");
    saveToHistory(plain, cipher, "SENT");
    setTimeout(() => {
      const rp = "MENSAJE RECIBIDO CORRECTAMENTE";
      const rc = encryptMessage(rp);
      const reply: Message = {
        id: String(Date.now() + 1),
        sender: "PEER",
        plain: rp,
        cipher: rc,
        timestamp: new Date().toLocaleTimeString().slice(0, 5),
      };
      setChatMessages((prev) => [...prev, reply]);
      saveToHistory(rp, rc, "RECEIVED");
    }, 3000);
  };

  // ── QR ─────────────────────────────────────────────────────────────────────
  const requestCameraPermission = async () => {
    setScanMode(true);
    const { status } = await Camera.requestCameraPermissionsAsync();
    setCameraPermission(status === "granted");
  };

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    setScanned(true);
    setScanMode(false);
    try {
      const parsed = JSON.parse(data);
      if (parsed.app === "CriptoApp_EF_Group3")
        saveKeys(parsed.transKey, parsed.tramaKey);
      else triggerToast("Código QR no reconocido", "error");
    } catch {
      triggerToast("Código QR inválido", "error");
    }
  };

  const copy = (text: string) => {
    Clipboard.setString(text);
    triggerToast("Texto copiado al portapapeles", "success");
  };

  // ── BT badge color ─────────────────────────────────────────────────────────
  const btColor =
    btStatus === "CONNECTED"
      ? C.primary
      : btStatus === "SCANNING"
        ? "#e6ac00"
        : C.muted;

  // ══════════════════════════════════════════════════════════════════════════
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerAccentBar} />
          <View>
            <Text style={styles.headerTitle}>CIFRADO DE MENSAJES</Text>
            <Text style={styles.headerTitle2}>PARA DISPOSITIVOS MÓVILES</Text>
            <Text style={styles.headerSub}>
              Método César con Variantes: Trama, Transposición y Números Primos
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={btStatus === "CONNECTED" ? disconnectBt : startBtScan}
          style={[styles.btBadge, { borderColor: btColor }]}
        >
          <MaterialCommunityIcons name="bluetooth" size={14} color={btColor} />
          <Text style={[styles.btText, { color: btColor }]}>
            {btStatus === "CONNECTED"
              ? "BT ON"
              : btStatus === "SCANNING"
                ? "..."
                : "BT"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Content ── */}
      <View style={styles.content}>
        {/* ════ CIFRADOR ════ */}
        {activeTab === "cipher" && (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            {/* Encrypt card */}
            <Animated.View
              entering={FadeInDown.duration(400)}
              style={styles.card}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[styles.cardDot, { backgroundColor: C.primary }]}
                />
                <Text style={styles.cardTitle}>ENCRIPTACIÓN</Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder="Escribe el mensaje en texto claro..."
                placeholderTextColor={C.muted}
                value={plainInput}
                onChangeText={setPlainInput}
                multiline
              />
              <AnimatedButton onPress={handleEncrypt} style={styles.btnPrimary}>
                <Ionicons
                  name="lock-closed"
                  size={16}
                  color={C.white}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.btnPrimaryText}>CIFRAR MENSAJE</Text>
              </AnimatedButton>

              {cipherOutput ? (
                <Animated.View
                  entering={FadeInDown.duration(300)}
                  style={styles.resultBox}
                >
                  <View style={styles.resultTopRow}>
                    <Text style={styles.resultLabel}>TEXTO CIFRADO:</Text>
                    <EyeButton
                      visible={showCipherOut}
                      onToggle={() => setShowCipherOut((v) => !v)}
                      color={C.primary}
                    />
                  </View>
                  <Text
                    style={styles.resultCipher}
                    numberOfLines={showCipherOut ? undefined : 1}
                  >
                    {showCipherOut
                      ? cipherOutput
                      : "●".repeat(Math.min(cipherOutput.length, 28))}
                  </Text>
                  {showCipherOut && (
                    <TouchableOpacity
                      onPress={() => copy(cipherOutput)}
                      style={styles.copyRow}
                    >
                      <Ionicons
                        name="copy-outline"
                        size={14}
                        color={C.primary}
                      />
                      <Text style={styles.copyLabel}>Copiar</Text>
                    </TouchableOpacity>
                  )}
                </Animated.View>
              ) : null}

              {/* Steps */}
              {steps && (
                <Animated.View
                  entering={FadeInDown.duration(400).delay(100)}
                  style={styles.stepsBox}
                >
                  <Text style={styles.stepsTitle}>
                    ▸ PASO A PASO DEL CIFRADO
                  </Text>

                  <StepRow
                    label="1. Bloque normalizado (25 chars):"
                    value={steps.cleaned}
                    color={C.dark}
                  />
                  <StepRow
                    label="2. RIEL — Entrada (9 chars):"
                    value={steps.bRiel}
                    color={C.dark}
                  />
                  <StepRow
                    label="   RIEL — Salida cifrada:"
                    value={steps.encRiel}
                    color={C.primary}
                  />
                  <StepRow
                    label="3. BI-BASE — Entrada (7 chars):"
                    value={steps.bBibase}
                    color={C.dark}
                  />
                  <StepRow
                    label="   BI-BASE — Salida cifrada:"
                    value={steps.encBibase}
                    color={C.accent}
                  />
                  <StepRow
                    label="4. TRI-BASE — Entrada (7 chars):"
                    value={steps.bTribase}
                    color={C.dark}
                  />
                  <StepRow
                    label="   TRI-BASE — Salida cifrada:"
                    value={steps.encTribase}
                    color={C.muted}
                  />
                  <StepRow
                    label="5. PADDING final (2 chars):"
                    value={steps.bPadding}
                    color={C.dark}
                  />
                  <View style={styles.combinedRow}>
                    <Text style={styles.combinedLabel}>RESULTADO FINAL:</Text>
                    <Text style={styles.combinedValue}>{steps.combined}</Text>
                  </View>
                </Animated.View>
              )}
            </Animated.View>

            {/* Decrypt card */}
            <Animated.View
              entering={FadeInDown.duration(400).delay(100)}
              style={[styles.card, { marginTop: 16 }]}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.cardDot, { backgroundColor: C.accent }]} />
                <Text style={[styles.cardTitle, { color: C.accent }]}>
                  DESCIFRADO
                </Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder="Pega aquí el mensaje cifrado..."
                placeholderTextColor={C.muted}
                value={cipherInput}
                onChangeText={setCipherInput}
                multiline
              />
              <AnimatedButton
                onPress={handleDecrypt}
                style={[styles.btnPrimary, { backgroundColor: C.accent }]}
              >
                <Ionicons
                  name="lock-open"
                  size={16}
                  color={C.white}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.btnPrimaryText}>DESCIFRAR MENSAJE</Text>
              </AnimatedButton>

              {plainOutput ? (
                <Animated.View
                  entering={FadeInDown.duration(300)}
                  style={[styles.resultBox, { borderLeftColor: C.accent }]}
                >
                  <View style={styles.resultTopRow}>
                    <Text style={[styles.resultLabel, { color: C.accent }]}>
                      MENSAJE DESCIFRADO:
                    </Text>
                    <EyeButton
                      visible={showPlainOut}
                      onToggle={() => setShowPlainOut((v) => !v)}
                      color={C.accent}
                    />
                  </View>
                  <Text
                    style={[styles.resultCipher, { color: C.dark }]}
                    numberOfLines={showPlainOut ? undefined : 1}
                  >
                    {showPlainOut
                      ? plainOutput
                      : "●".repeat(Math.min(plainOutput.length, 28))}
                  </Text>
                  {showPlainOut && (
                    <TouchableOpacity
                      onPress={() => copy(plainOutput)}
                      style={styles.copyRow}
                    >
                      <Ionicons
                        name="copy-outline"
                        size={14}
                        color={C.accent}
                      />
                      <Text style={[styles.copyLabel, { color: C.accent }]}>
                        Copiar
                      </Text>
                    </TouchableOpacity>
                  )}
                </Animated.View>
              ) : null}
            </Animated.View>
          </ScrollView>
        )}

        {/* ════ CHAT BT ════ */}
        {activeTab === "chat" && (
          <View style={styles.fill}>
            {btStatus !== "CONNECTED" ? (
              <Animated.View
                entering={FadeIn.duration(400)}
                style={styles.centered}
              >
                <View style={styles.btIcon}>
                  <MaterialCommunityIcons
                    name="bluetooth-off"
                    size={40}
                    color={C.muted}
                  />
                </View>
                <Text style={styles.emptyTitle}>Sin conexión Bluetooth</Text>
                <Text style={styles.emptyDesc}>
                  Conéctate a otro dispositivo para iniciar el chat con cifrado
                  de extremo a extremo.
                </Text>
                <AnimatedButton onPress={startBtScan} style={styles.btnPrimary}>
                  <MaterialCommunityIcons
                    name="bluetooth-connect"
                    size={16}
                    color={C.white}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.btnPrimaryText}>
                    CONECTAR DISPOSITIVO
                  </Text>
                </AnimatedButton>
              </Animated.View>
            ) : (
              <View style={styles.fill}>
                <View style={styles.chatTopBar}>
                  <View style={styles.btOnDot} />
                  <View>
                    <Text style={styles.chatDevice}>
                      {connectedDevice?.name}
                    </Text>
                    <Text style={styles.chatMac}>
                      {connectedDevice?.address}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={disconnectBt}
                    style={styles.disconnectBtn}
                  >
                    <Text style={styles.disconnectText}>Desconectar</Text>
                  </TouchableOpacity>
                </View>

                <FlatList
                  data={chatMessages}
                  keyExtractor={(i) => i.id}
                  contentContainerStyle={styles.chatList}
                  renderItem={({ item }) => (
                    <Animated.View
                      entering={FadeInDown.duration(300)}
                      style={[
                        styles.msgWrap,
                        item.sender === "ME" ? styles.msgRight : styles.msgLeft,
                      ]}
                    >
                      <View
                        style={[
                          styles.bubble,
                          item.sender === "ME"
                            ? styles.bubbleMe
                            : styles.bubblePeer,
                        ]}
                      >
                        <Text style={styles.bubbleLabel}>Texto plano</Text>
                        <Text style={styles.bubblePlain}>{item.plain}</Text>
                        <View style={styles.bubbleDivider} />
                        <Text style={styles.bubbleLabel}>
                          En tránsito (cifrado)
                        </Text>
                        <Text style={styles.bubbleCipher}>{item.cipher}</Text>
                        <Text style={styles.bubbleTime}>{item.timestamp}</Text>
                      </View>
                    </Animated.View>
                  )}
                />

                <View style={styles.chatInputBar}>
                  <TextInput
                    style={styles.chatInput}
                    placeholder="Escribe tu mensaje..."
                    placeholderTextColor={C.muted}
                    value={chatInput}
                    onChangeText={setChatInput}
                  />
                  <TouchableOpacity
                    onPress={sendBtMessage}
                    style={styles.sendBtn}
                  >
                    <Ionicons name="send" size={18} color={C.white} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        {/* ════ QR ════ */}
        {activeTab === "qr" && (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              entering={FadeInDown.duration(400)}
              style={styles.card}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[styles.cardDot, { backgroundColor: C.primary }]}
                />
                <Text style={styles.cardTitle}>COMPARTIR CLAVES</Text>
              </View>
              <Text style={styles.cardDesc}>
                El otro dispositivo debe escanear este QR para sincronizar las
                mismas claves de cifrado.
              </Text>
              <View style={styles.qrBox}>
                {qrValue ? (
                  <QRCode
                    value={qrValue}
                    size={SW * 0.5}
                    color={C.dark}
                    backgroundColor={C.white}
                  />
                ) : null}
              </View>
              <View style={styles.keyRow}>
                <Ionicons
                  name="key-outline"
                  size={12}
                  color={C.muted}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.keyLabel}>Transposición:</Text>
                <Text style={styles.keyValue}>
                  {showQrKeys ? transKey : "●●●●●●●"}
                </Text>
                <EyeButton
                  visible={showQrKeys}
                  onToggle={() => setShowQrKeys((v) => !v)}
                />
              </View>
              <View style={styles.keyRow}>
                <Ionicons
                  name="key-outline"
                  size={12}
                  color={C.muted}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.keyLabel}>Trama:</Text>
                <Text style={styles.keyValue}>
                  {showQrKeys ? tramaKey : "●●●●●●●"}
                </Text>
              </View>
            </Animated.View>

            <Animated.View
              entering={FadeInDown.duration(400).delay(100)}
              style={[styles.card, { marginTop: 16 }]}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.cardDot, { backgroundColor: C.accent }]} />
                <Text style={[styles.cardTitle, { color: C.accent }]}>
                  ESCANEAR QR
                </Text>
              </View>
              {scanMode ? (
                <View style={styles.camWrap}>
                  {cameraPermission === null ? (
                    <ActivityIndicator color={C.primary} />
                  ) : cameraPermission === false ? (
                    <Text style={styles.cardDesc}>Sin permiso de cámara.</Text>
                  ) : (
                    <CameraView
                      onBarcodeScanned={
                        scanned ? undefined : handleBarCodeScanned
                      }
                      style={StyleSheet.absoluteFill}
                    />
                  )}
                  <TouchableOpacity
                    onPress={() => setScanMode(false)}
                    style={styles.camClose}
                  >
                    <Text
                      style={{
                        color: C.white,
                        fontWeight: "700",
                        fontSize: 12,
                      }}
                    >
                      Cerrar
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <AnimatedButton
                    onPress={requestCameraPermission}
                    style={styles.btnPrimary}
                  >
                    <Ionicons
                      name="camera"
                      size={16}
                      color={C.white}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.btnPrimaryText}>ABRIR CÁMARA</Text>
                  </AnimatedButton>
                  <AnimatedButton
                    onPress={() =>
                      handleBarCodeScanned({
                        data: JSON.stringify({
                          transKey: "5248967",
                          tramaKey: "5864237",
                          app: "CriptoApp_EF_Group3",
                        }),
                      })
                    }
                    style={[styles.btnSecondary, { marginTop: 10 }]}
                  >
                    <Text style={styles.btnSecondaryText}>
                      SIMULAR SINCRONIZACIÓN
                    </Text>
                  </AnimatedButton>
                </>
              )}
            </Animated.View>
          </ScrollView>
        )}

        {/* ════ HISTORIAL ════ */}
        {activeTab === "history" && (
          <View style={styles.fill}>
            <View style={styles.histHeader}>
              <Text style={styles.cardTitle}>HISTORIAL</Text>
              <TouchableOpacity onPress={clearHistory} style={styles.clearBtn}>
                <Ionicons name="trash-outline" size={14} color={C.accent} />
                <Text style={[styles.copyLabel, { color: C.accent }]}>
                  Limpiar
                </Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={history}
              keyExtractor={(i) => i.id}
              contentContainerStyle={{
                padding: 14,
                gap: 10,
                paddingBottom: 30,
              }}
              renderItem={({ item }) => (
                <Animated.View
                  entering={FadeInLeft.duration(300)}
                  style={styles.histItem}
                >
                  <View style={styles.histMeta}>
                    <View
                      style={[
                        styles.histBadge,
                        {
                          backgroundColor:
                            item.type === "SENT" ||
                            item.type === "MANUAL_ENCRYPT"
                              ? C.primary
                              : C.accent,
                        },
                      ]}
                    >
                      <Text style={styles.histBadgeText}>{item.type}</Text>
                    </View>
                    <Text style={styles.histTime}>{item.timestamp}</Text>
                  </View>
                  <Text style={styles.histLabel}>Plano:</Text>
                  <Text style={styles.histPlain}>{item.original}</Text>
                  <View style={styles.histDivider} />
                  <Text style={styles.histLabel}>Cifrado:</Text>
                  <Text style={styles.histCipher}>{item.encrypted}</Text>
                </Animated.View>
              )}
              ListEmptyComponent={
                <View style={styles.centered}>
                  <Ionicons name="time-outline" size={40} color={C.muted} />
                  <Text style={styles.emptyTitle}>Sin registros</Text>
                  <Text style={styles.emptyDesc}>
                    Las operaciones de cifrado aparecerán aquí.
                  </Text>
                </View>
              }
            />
          </View>
        )}

        {/* ════ SETTINGS / MATRICES ════ */}
        {activeTab === "settings" && (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            {/* Keys config */}
            <Animated.View
              entering={FadeInDown.duration(400)}
              style={[styles.card, saveCardAnimatedStyle]}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[styles.cardDot, { backgroundColor: C.primary }]}
                />
                <Text style={styles.cardTitle}>CONFIGURAR CLAVES</Text>
              </View>
              <View style={styles.configKeyHeader}>
                <Text style={styles.inputLabel}>Claves de Cifrado</Text>
                <EyeButton
                  visible={showConfigKeys}
                  onToggle={() => setShowConfigKeys((v) => !v)}
                  color={C.primary}
                />
              </View>
              <Text style={styles.inputLabel}>Clave de Transposición:</Text>
              <View style={styles.inputWithEye}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  value={transKey}
                  onChangeText={setTransKey}
                  keyboardType="numeric"
                  secureTextEntry={!showConfigKeys}
                />
              </View>
              <Text style={[styles.inputLabel, { marginTop: 10 }]}>
                Clave Trama:
              </Text>
              <View style={styles.inputWithEye}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  value={tramaKey}
                  onChangeText={setTramaKey}
                  keyboardType="numeric"
                  secureTextEntry={!showConfigKeys}
                />
              </View>
              <AnimatedButton
                onPress={() => saveKeys(transKey, tramaKey)}
                style={styles.btnPrimary}
              >
                <Ionicons
                  name="save"
                  size={16}
                  color={C.white}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.btnPrimaryText}>GUARDAR Y SINCRONIZAR</Text>
              </AnimatedButton>
            </Animated.View>

            {/* Bibase matrix */}
            <Animated.View
              entering={FadeInDown.duration(400).delay(100)}
              style={[styles.card, { marginTop: 16 }]}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.cardDot, { backgroundColor: C.accent }]} />
                <Text style={[styles.cardTitle, { color: C.accent, flex: 1 }]}>
                  MATRIZ BI-BASE (6×6)
                </Text>
                <EyeButton
                  visible={showMatrix}
                  onToggle={() => setShowMatrix((v) => !v)}
                  color={C.accent}
                />
              </View>
              <View style={styles.matrixWrap}>
                {/* Header row with keys */}
                <View style={styles.matrixRow}>
                  <View style={[styles.cell, styles.headerCell]} />
                  {BIBASE_KEYS.map((k, i) => (
                    <View key={i} style={[styles.cell, styles.headerCell]}>
                      <Text style={styles.headerCellText}>
                        {showMatrix ? k : "•"}
                      </Text>
                    </View>
                  ))}
                </View>
                {BIBASE_MATRIX.map((row, rIdx) => (
                  <View key={rIdx} style={styles.matrixRow}>
                    <View style={[styles.cell, styles.headerCell]}>
                      <Text style={styles.headerCellText}>
                        {showMatrix ? BIBASE_KEYS[rIdx] : "•"}
                      </Text>
                    </View>
                    {row.map((cell, cIdx) => (
                      <View key={cIdx} style={styles.cell}>
                        <Text style={styles.cellText}>
                          {showMatrix ? cell : "•"}
                        </Text>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            </Animated.View>

            {/* Alphabets */}
            <Animated.View
              entering={FadeInDown.duration(400).delay(200)}
              style={[styles.card, { marginTop: 16 }]}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.cardDot, { backgroundColor: C.muted }]} />
                <Text style={[styles.cardTitle, { color: C.muted, flex: 1 }]}>
                  ALFABETOS BASE
                </Text>
                <EyeButton
                  visible={showAlphabets}
                  onToggle={() => setShowAlphabets((v) => !v)}
                  color={C.muted}
                />
              </View>
              <Text style={styles.alphLabel}>
                LL — Alfabeto de 37 elementos:
              </Text>
              <Text style={styles.alphText}>
                {showAlphabets ? LL.join(" · ") : LL.map(() => "•").join(" · ")}
              </Text>
              <View style={styles.alphDivider} />
              <Text style={styles.alphLabel}>XP — Alfabeto permutado:</Text>
              <Text style={styles.alphText}>
                {showAlphabets ? XP.join(" · ") : XP.map(() => "•").join(" · ")}
              </Text>
            </Animated.View>

            {/* Key configuration history */}
            <Animated.View
              entering={FadeInDown.duration(400).delay(300)}
              style={[styles.card, { marginTop: 16, marginBottom: 20 }]}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[styles.cardDot, { backgroundColor: C.primary }]}
                />
                <Text style={[styles.cardTitle, { color: C.primary, flex: 1 }]}>
                  HISTORIAL DE CLAVES
                </Text>
                {keyHistory.length > 0 && (
                  <TouchableOpacity
                    onPress={async () => {
                      setKeyHistory([]);
                      await AsyncStorage.removeItem("key_config_history");
                      triggerToast("Historial de claves eliminado", "success");
                    }}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Ionicons name="trash-outline" size={14} color={C.accent} />
                    <Text
                      style={{
                        fontSize: 10,
                        color: C.accent,
                        fontWeight: "700",
                      }}
                    >
                      Limpiar
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              {keyHistory.length === 0 ? (
                <Text style={styles.cardDesc}>
                  No hay registros de cambios de claves anteriores.
                </Text>
              ) : (
                <View style={{ gap: 8 }}>
                  {keyHistory.slice(0, 5).map((kh) => (
                    <View key={kh.id} style={styles.histItemKey}>
                      <Text style={styles.histKeyTime}>{kh.timestamp}</Text>
                      <View
                        style={{ flexDirection: "row", gap: 12, marginTop: 2 }}
                      >
                        <Text style={styles.histKeyText}>
                          Transp:{" "}
                          <Text style={{ fontWeight: "700" }}>
                            {kh.transKey}
                          </Text>
                        </Text>
                        <Text style={styles.histKeyText}>
                          Trama:{" "}
                          <Text style={{ fontWeight: "700" }}>
                            {kh.tramaKey}
                          </Text>
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </Animated.View>
          </ScrollView>
        )}

        {/* ════ CREDITS ════ */}
        {activeTab === "credits" && (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            {/* Fondo de bits sutil */}
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <Text style={styles.binaryText}>
                {Array(700)
                  .fill(null)
                  .map(() => Math.round(Math.random()))
                  .join(" ")}
              </Text>
            </View>

            {/* Cabecera Académica */}
            <Animated.View
              entering={FadeInDown.duration(400)}
              style={styles.creditsHeader}
            >
              <Ionicons
                name="school"
                size={40}
                color={C.primary}
                style={{ alignSelf: "center", marginBottom: 8 }}
              />
              <Text style={styles.uniTitle}>UNIVERSIDAD AUTÓNOMA DEL PERÚ</Text>
              <Text style={styles.posgradoSubtitle}>Escuela de Posgrado</Text>
              <Text style={styles.maestriaTitle}>
                Maestría en Ciberseguridad
              </Text>
              <View style={styles.creditsDivider} />
              <Text style={styles.courseText}>
                Curso: Criptografía, protección de datos y privacidad
              </Text>
              <Text style={styles.evalText}>
                Evaluación Final - Proyecto "Encriptador"
              </Text>
            </Animated.View>

            {/* Equipo de Desarrollo */}
            <Text style={styles.sectionTitle}>EQUIPO DE DESARROLLO</Text>

            {/* Elmer Valerio - Líder de Proyecto */}
            <Animated.View
              entering={FadeInDown.duration(400).delay(100)}
              style={[styles.card, styles.leaderCard]}
            >
              <View style={styles.leaderBadge}>
                <Ionicons name="star" size={11} color={C.white} />
                <Text style={styles.leaderBadgeText}>LÍDER DE PROYECTO</Text>
              </View>
              <View style={styles.memberRow}>
                <Image source={valerioImg} style={styles.avatarLarge} />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberNameLarge}>
                    Ing. Elmer Valerio Gomez Alcos
                  </Text>
                  <Text style={styles.memberRoleLarge}>
                    Director & Líder de Proyecto
                  </Text>
                  <View style={styles.socialButtons}>
                    <TouchableOpacity
                      style={[styles.socialButton, styles.socialLinkedin]}
                      onPress={() =>
                        Linking.openURL(
                          "https://www.linkedin.com/in/elmer-valerio-gomez-alcos-8b74b7173/",
                        )
                      }
                    >
                      <Ionicons
                        name="logo-linkedin"
                        size={14}
                        color={C.white}
                      />
                      <Text style={styles.socialButtonText}>LinkedIn</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.socialButton, styles.socialWsp]}
                      onPress={() =>
                        Linking.openURL("https://wa.me/51931537331")
                      }
                    >
                      <Ionicons
                        name="logo-whatsapp"
                        size={14}
                        color={C.white}
                      />
                      <Text style={styles.socialButtonText}>WhatsApp</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Animated.View>

            {/* Berzeo Pompilla - Especialista en Criptografía */}
            <Animated.View
              entering={FadeInDown.duration(400).delay(200)}
              style={[styles.card, styles.leaderCard]}
            >
              <View style={styles.leaderBadge}>
                <Ionicons name="star" size={11} color={C.white} />
                <Text style={styles.leaderBadgeText}>
                  ESPECIALISTA EN CRIPTOGRAFÍA
                </Text>
              </View>
              <View style={styles.memberRow}>
                <Image source={berzeoImg} style={styles.avatarLarge} />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberNameLarge}>
                    Ing. Berzeo Pompilla Yepez
                  </Text>
                  <Text style={styles.memberRoleLarge}>
                    Especialista en Criptografía
                  </Text>
                  <View style={styles.socialButtons}>
                    <TouchableOpacity
                      style={[styles.socialButton, styles.socialLinkedin]}
                      onPress={() =>
                        Linking.openURL(
                          "https://www.linkedin.com/in/berzeo-pompilla-yepez-166270226/",
                        )
                      }
                    >
                      <Ionicons
                        name="logo-linkedin"
                        size={14}
                        color={C.white}
                      />
                      <Text style={styles.socialButtonText}>LinkedIn</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.socialButton, styles.socialWsp]}
                      onPress={() =>
                        Linking.openURL("https://wa.me/51992416513")
                      }
                    >
                      <Ionicons
                        name="logo-whatsapp"
                        size={14}
                        color={C.white}
                      />
                      <Text style={styles.socialButtonText}>WhatsApp</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Animated.View>

            {/* Mauro Serrano - Especialista en Seguridad de Datos */}
            <Animated.View
              entering={FadeInDown.duration(400).delay(300)}
              style={[styles.card, styles.leaderCard, { marginBottom: 24 }]}
            >
              <View style={styles.leaderBadge}>
                <Ionicons name="star" size={11} color={C.white} />
                <Text style={styles.leaderBadgeText}>
                  ESPECIALISTA EN SEGURIDAD DE DATOS
                </Text>
              </View>
              <View style={styles.memberRow}>
                <Image source={mauroImg} style={styles.avatarLarge} />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberNameLarge}>
                    Ing. Mauro Serrano Quispe
                  </Text>
                  <Text style={styles.memberRoleLarge}>
                    Especialista en Seguridad de Datos
                  </Text>
                  <View style={styles.socialButtons}>
                    <TouchableOpacity
                      style={[styles.socialButton, styles.socialLinkedin]}
                      onPress={() =>
                        Linking.openURL(
                          "https://www.linkedin.com/in/mauro-serrano-quispe-4aa262374/",
                        )
                      }
                    >
                      <Ionicons
                        name="logo-linkedin"
                        size={14}
                        color={C.white}
                      />
                      <Text style={styles.socialButtonText}>LinkedIn</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.socialButton, styles.socialWsp]}
                      onPress={() =>
                        Linking.openURL("https://wa.me/51937358319")
                      }
                    >
                      <Ionicons
                        name="logo-whatsapp"
                        size={14}
                        color={C.white}
                      />
                      <Text style={styles.socialButtonText}>WhatsApp</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Animated.View>
          </ScrollView>
        )}
      </View>

      {/* ── Custom Modal & Toast Overlay ── */}
      <CustomModal
        visible={modalVisible}
        title={modalTitle}
        message={modalMessage}
        type={modalType}
        onConfirm={modalConfirmAction}
        onCancel={modalCancelAction}
      />
      <CustomToast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
      />

      {/* ── Tab Bar ── */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={styles.tabBtn}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.tabIndicator,
                  active && styles.tabIndicatorActive,
                ]}
              />
              <Ionicons
                name={tab.icon as any}
                size={20}
                color={active ? C.primary : C.muted}
              />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

// ─── Custom Modal Component ──────────────────────────────────────────────────
function CustomModal({
  visible,
  title,
  message,
  type,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  type: "alert" | "confirm";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!visible) return null;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(150)}
        style={styles.modalOverlay}
      >
        <Animated.View
          entering={FadeInDown.springify().damping(12)}
          exiting={FadeOut.duration(150)}
          style={styles.modalContainer}
        >
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>
          <View style={styles.modalButtons}>
            {type === "confirm" && (
              <TouchableOpacity
                onPress={onCancel}
                style={styles.modalBtnSecondary}
              >
                <Text style={styles.modalBtnSecondaryText}>Cancelar</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={onConfirm}
              style={styles.modalBtnPrimary}
            >
              <Text style={styles.modalBtnPrimaryText}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

// ─── Custom Toast Component ──────────────────────────────────────────────────
function CustomToast({
  visible,
  message,
  type,
}: {
  visible: boolean;
  message: string;
  type: "success" | "error" | "info";
}) {
  if (!visible) return null;
  const color =
    type === "success" ? "#F2811D" : type === "error" ? "#A64732" : "#A69586";
  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      exiting={FadeOutUp.duration(150)}
      style={[styles.toastContainer, { borderLeftColor: color }]}
    >
      <Ionicons
        name={
          type === "success"
            ? "checkmark-circle"
            : type === "error"
              ? "alert-circle"
              : "information-circle"
        }
        size={18}
        color={color}
        style={{ marginRight: 8 }}
      />
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
}

// ─── Step Row Helper ──────────────────────────────────────────────────────────
function StepRow({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={SR.row}>
      <Text style={SR.label}>{label}</Text>
      <Text style={[SR.value, { color }]}>{value}</Text>
    </View>
  );
}

const SR = StyleSheet.create({
  row: { marginBottom: 6 },
  label: { fontSize: 10, color: C.muted, fontWeight: "600", marginBottom: 2 },
  value: {
    fontSize: 13,
    fontWeight: "700",
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
  },
});

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  fill: { flex: 1 },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
    gap: 12,
  },

  // ── Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", flex: 1, gap: 10 },
  headerAccentBar: {
    width: 4,
    height: 36,
    backgroundColor: C.primary,
    borderRadius: 2,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: C.dark,
    letterSpacing: 0.8,
  },
  headerTitle2: {
    fontSize: 11,
    fontWeight: "700",
    color: C.accent,
    letterSpacing: 0.5,
  },
  headerSub: { fontSize: 9, color: C.muted, marginTop: 1, flexShrink: 1 },

  btBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
    marginLeft: 8,
  },
  btText: { fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },

  // ── Content
  content: { flex: 1, backgroundColor: C.bg },
  scroll: { padding: 14, paddingBottom: 30 },

  // ── Cards
  card: {
    backgroundColor: C.card,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  cardDot: { width: 10, height: 10, borderRadius: 5 },
  cardTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: C.dark,
    letterSpacing: 1,
  },
  cardDesc: {
    fontSize: 11.5,
    color: C.muted,
    marginBottom: 12,
    lineHeight: 16,
  },

  // ── Inputs
  inputLabel: {
    fontSize: 11,
    color: C.muted,
    fontWeight: "600",
    marginBottom: 4,
    marginTop: 8,
  },
  configKeyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
    marginTop: 4,
  },
  inputWithEye: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  input: {
    backgroundColor: C.inputBg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    fontSize: 14,
    color: C.dark,
    marginBottom: 12,
    minHeight: 44,
  },

  // ── Buttons
  btnPrimary: {
    backgroundColor: C.primary,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  btnPrimaryText: {
    color: C.white,
    fontWeight: "800",
    fontSize: 13,
    letterSpacing: 0.8,
  },
  btnSecondary: {
    backgroundColor: C.inputBg,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  btnSecondaryText: {
    color: C.dark,
    fontWeight: "700",
    fontSize: 13,
    letterSpacing: 0.5,
  },

  // ── Result
  resultBox: {
    marginTop: 14,
    backgroundColor: C.inputBg,
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
  },
  resultTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  resultLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: C.muted,
    letterSpacing: 1,
  },
  resultCipher: {
    fontSize: 16,
    fontWeight: "700",
    color: C.primary,
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
  },
  copyRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8 },
  copyLabel: { fontSize: 11, color: C.primary, fontWeight: "700" },

  // ── Steps
  stepsBox: {
    marginTop: 14,
    backgroundColor: C.inputBg,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  stepsTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: C.dark,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  combinedRow: {
    marginTop: 8,
    backgroundColor: C.white,
    borderRadius: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: C.primary,
  },
  combinedLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: C.primary,
    letterSpacing: 1,
    marginBottom: 4,
  },
  combinedValue: {
    fontSize: 14,
    fontWeight: "900",
    color: C.dark,
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
  },

  // ── Chat
  chatTopBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  btOnDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.primary,
  },
  chatDevice: { fontSize: 12, fontWeight: "800", color: C.dark },
  chatMac: { fontSize: 9, color: C.muted },
  disconnectBtn: { marginLeft: "auto", padding: 4 },
  disconnectText: { fontSize: 11, color: C.accent, fontWeight: "700" },
  chatList: { padding: 14, gap: 12 },
  msgWrap: { flexDirection: "row", width: "100%" },
  msgRight: { justifyContent: "flex-end" },
  msgLeft: { justifyContent: "flex-start" },
  bubble: { maxWidth: "80%", borderRadius: 10, padding: 10 },
  bubbleMe: {
    backgroundColor: C.primary + "18",
    borderWidth: 1,
    borderColor: C.primary,
  },
  bubblePeer: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },
  bubbleLabel: {
    fontSize: 8,
    fontWeight: "700",
    color: C.muted,
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  bubblePlain: { fontSize: 13, color: C.dark, marginBottom: 4 },
  bubbleDivider: { height: 1, backgroundColor: C.border, marginVertical: 4 },
  bubbleCipher: {
    fontSize: 11,
    color: C.accent,
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
  },
  bubbleTime: { fontSize: 8, color: C.muted, textAlign: "right", marginTop: 4 },
  chatInputBar: {
    flexDirection: "row",
    padding: 10,
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderTopColor: C.border,
    gap: 8,
    alignItems: "center",
  },
  chatInput: {
    flex: 1,
    backgroundColor: C.inputBg,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    color: C.dark,
    borderWidth: 1,
    borderColor: C.border,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  btIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: C.inputBg,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: "800", color: C.dark },
  emptyDesc: {
    fontSize: 12,
    color: C.muted,
    textAlign: "center",
    lineHeight: 18,
  },

  // ── QR
  qrBox: {
    alignItems: "center",
    padding: 20,
    backgroundColor: C.white,
    borderRadius: 12,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  keyRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  keyLabel: { fontSize: 11, color: C.muted, fontWeight: "600", flex: 1 },
  keyValue: {
    fontSize: 13,
    fontWeight: "800",
    color: C.dark,
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
  },
  camWrap: {
    height: 220,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: C.dark,
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  camClose: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    backgroundColor: C.accent,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
  },

  // ── History
  histHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    backgroundColor: C.white,
  },
  clearBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  histItem: {
    backgroundColor: C.white,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  histMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  histBadge: { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  histBadgeText: {
    fontSize: 8,
    fontWeight: "900",
    color: C.white,
    letterSpacing: 0.5,
  },
  histTime: { fontSize: 9, color: C.muted },
  histLabel: {
    fontSize: 9,
    color: C.muted,
    fontWeight: "600",
    marginBottom: 2,
  },
  histPlain: { fontSize: 13, color: C.dark, marginBottom: 4 },
  histDivider: { height: 1, backgroundColor: C.border, marginVertical: 4 },
  histCipher: {
    fontSize: 11,
    color: C.accent,
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
  },

  // ── Matrix
  matrixWrap: { alignItems: "center", marginTop: 8 },
  matrixRow: { flexDirection: "row" },
  cell: {
    width: (SW - 32 - 28) / 7,
    height: (SW - 32 - 28) / 7,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: C.border,
  },
  headerCell: { backgroundColor: C.primary + "22" },
  headerCellText: { fontSize: 9, fontWeight: "800", color: C.primary },
  cellText: {
    fontSize: 9,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
  },

  // ── Alphabets
  alphLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: C.muted,
    marginBottom: 4,
    marginTop: 8,
  },
  alphText: {
    fontSize: 11,
    color: C.dark,
    lineHeight: 18,
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
  },
  alphDivider: { height: 1, backgroundColor: C.border, marginVertical: 10 },

  // ── Historial de claves
  histItemKey: {
    backgroundColor: C.inputBg,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  histKeyTime: {
    fontSize: 9,
    color: C.muted,
    fontWeight: "700",
  },
  histKeyText: {
    fontSize: 11,
    color: C.dark,
  },

  // ── Tab Bar
  tabBar: {
    flexDirection: "row",
    height: 60,
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderTopColor: C.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 6,
  },
  tabBtn: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2 },
  tabIndicator: {
    height: 2,
    width: 20,
    borderRadius: 1,
    backgroundColor: "transparent",
    marginBottom: 2,
  },
  tabIndicatorActive: { backgroundColor: C.primary },
  tabLabel: { fontSize: 9, color: C.muted, fontWeight: "600" },
  tabLabelActive: { color: C.primary, fontWeight: "800" },

  // ── Custom Modal & Toast Overlay Styles
  modalOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
  },
  modalContainer: {
    width: SW * 0.82,
    backgroundColor: C.white,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: C.dark,
    marginBottom: 8,
    textAlign: "center",
  },
  modalMessage: {
    fontSize: 13,
    color: C.muted,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    width: "100%",
    gap: 10,
    justifyContent: "center",
  },
  modalBtnPrimary: {
    flex: 1,
    backgroundColor: C.primary,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  modalBtnPrimaryText: {
    color: C.white,
    fontWeight: "800",
    fontSize: 13,
  },
  modalBtnSecondary: {
    flex: 1,
    backgroundColor: C.inputBg,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  modalBtnSecondaryText: {
    color: C.dark,
    fontWeight: "700",
    fontSize: 13,
  },
  toastContainer: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: C.white,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 8,
    borderLeftWidth: 4,
    zIndex: 10000,
  },
  toastText: {
    fontSize: 12.5,
    color: C.dark,
    fontWeight: "700",
    flexShrink: 1,
  },

  // ── Credits View Styles
  binaryText: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    fontSize: 10,
    color: "rgba(242, 129, 29, 0.035)", // F2811D sutil
    lineHeight: 14,
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
    overflow: "hidden",
    padding: 10,
  },
  creditsHeader: {
    backgroundColor: C.white,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 2,
  },
  uniTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: C.dark,
    textAlign: "center",
  },
  posgradoSubtitle: {
    fontSize: 11,
    fontWeight: "700",
    color: C.muted,
    marginTop: 2,
    textAlign: "center",
  },
  maestriaTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: C.primary,
    marginTop: 4,
    textAlign: "center",
  },
  creditsDivider: {
    height: 1,
    backgroundColor: C.border,
    width: "80%",
    marginVertical: 12,
  },
  courseText: {
    fontSize: 10.5,
    color: C.dark,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 4,
  },
  evalText: {
    fontSize: 10.5,
    color: C.accent,
    fontWeight: "800",
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "900",
    color: C.muted,
    marginBottom: 10,
    letterSpacing: 1,
  },
  leaderCard: {
    borderWidth: 1.5,
    borderColor: C.primary,
    paddingTop: 24, // Espacio para el badge
    overflow: "visible",
    marginBottom: 16,
  },
  leaderBadge: {
    position: "absolute",
    top: -10,
    left: 12,
    backgroundColor: C.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  leaderBadgeText: {
    color: C.white,
    fontSize: 8.5,
    fontWeight: "900",
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  avatarLarge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: C.primary,
    backgroundColor: C.inputBg,
  },
  memberInfo: {
    flex: 1,
    justifyContent: "center",
  },
  memberNameLarge: {
    fontSize: 13.5,
    fontWeight: "900",
    color: C.dark,
  },
  memberRoleLarge: {
    fontSize: 11,
    fontWeight: "700",
    color: C.muted,
    marginVertical: 4,
  },
  socialButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  socialButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  socialLinkedin: {
    backgroundColor: "#0077B5",
  },
  socialWsp: {
    backgroundColor: "#25D366",
  },
  socialButtonText: {
    color: C.white,
    fontSize: 10,
    fontWeight: "800",
  },
  creditsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  memberCol: {
    flex: 1,
    alignItems: "center",
    padding: 12,
  },
  avatarMedium: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: C.border,
    marginBottom: 8,
    backgroundColor: C.inputBg,
  },
  memberName: {
    fontSize: 11,
    fontWeight: "800",
    color: C.dark,
    textAlign: "center",
  },
  memberRole: {
    fontSize: 9.5,
    fontWeight: "600",
    color: C.muted,
    marginTop: 2,
    textAlign: "center",
  },
});
